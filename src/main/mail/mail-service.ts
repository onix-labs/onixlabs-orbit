import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { FlagMessageRequest } from '@shared/mail/flag-message-request';
import type { ListMessagesRequest } from '@shared/mail/list-messages-request';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MarkReadRequest } from '@shared/mail/mark-read-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { MoveMessageRequest } from '@shared/mail/move-message-request';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';

import type { AccountDirectory } from '../accounts/account-directory';
import type { AttachmentSaver } from './attachments/attachment-saver';
import { isInvitationAttachment } from './attachments/is-invitation-attachment';
import type { MailCacheStore } from './cache/mail-cache-store';
import type { MailMessageDetail } from './cache/mail-message-detail';
import type { CalendarReply } from './cross-part/calendar-reply';
import { MailNotFoundError } from './errors/mail-not-found-error';
import type { MessageDetailLoader } from './message-detail-loader';
import type { AttachmentContent } from './providers/attachment-content';
import type { MailProvider } from './providers/mail-provider';
import type { MailProviderRegistry } from './providers/mail-provider-registry';
import type { MailSynchronizer } from './sync/mail-synchronizer';

/**
 * Everything windows and agents can do with mail. Reads come from the local cache (fast and
 * offline); changes go to the provider first, then the cache, then every window hears of it.
 */
export class MailService {
  public constructor(
    private readonly accounts: AccountDirectory,
    private readonly cache: MailCacheStore,
    private readonly providers: MailProviderRegistry,
    private readonly details: MessageDetailLoader,
    private readonly synchronizer: MailSynchronizer,
    private readonly saver: AttachmentSaver,
    private readonly syncNow: () => Promise<void>,
    private readonly syncSoon: () => void,
    private readonly onChanged: (accountId: AccountId | undefined) => Promise<void>,
    private readonly now: () => number,
  ) {}

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    let folders: ReadonlyArray<MailFolder> = await this.cache.listFolders();
    if (folders.length === 0 && (await this.accounts.list(AccountCapability.Mail)).length > 0) {
      await this.syncNow();
      folders = await this.cache.listFolders();
    }
    const accounts: ReadonlyArray<AccountId> = (await this.accounts.list(AccountCapability.Mail)).map(
      (account: Account): AccountId => account.id,
    );
    return [...folders].sort(
      (a: MailFolder, b: MailFolder): number => accounts.indexOf(a.accountId) - accounts.indexOf(b.accountId),
    );
  }

  public async listMessages(request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    if (request.folder === undefined) {
      if ((await this.cache.listFolders()).length === 0) {
        await this.syncNow();
      }
      return this.cache.listMessages(undefined, request.limit);
    }
    if (!(await this.cache.wasSynced(request.folder))) {
      const folder: MailFolder = await this.folderOf(request.folder);
      await this.synchronizer.syncFolder(await this.account(request.folder.accountId), folder);
    }
    return this.cache.listMessages(request.folder, request.limit);
  }

  /**
   * The newest messages in each account's folder with a role.
   * @param role The role, such as the inbox.
   * @param accountId One account; `undefined` for all.
   * @param limit How many.
   * @returns Returns them, newest first.
   */
  public async listByRole(
    role: MailFolderRole,
    accountId: AccountId | undefined,
    limit: number,
  ): Promise<ReadonlyArray<MailMessageSummary>> {
    if (role === MailFolderRole.Inbox && accountId === undefined) {
      return this.listMessages({ limit });
    }
    const accounts: ReadonlyArray<Account> =
      accountId === undefined ? await this.accounts.list(AccountCapability.Mail) : [await this.account(accountId)];
    const messages: Array<MailMessageSummary> = [];
    for (const account of accounts) {
      const folder: MailFolder | undefined = await this.cache.folderByRole(account.id, role);
      if (folder !== undefined) {
        messages.push(...(await this.listMessages({ folder: { accountId: account.id, folderId: folder.id }, limit })));
      }
    }
    return messages
      .sort((a: MailMessageSummary, b: MailMessageSummary): number => b.receivedAt.localeCompare(a.receivedAt))
      .slice(0, limit);
  }

  public async search(request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>> {
    return this.cache.search(request.query, request.accountId, request.limit);
  }

  public async getMessage(ref: MessageRef): Promise<MailMessage> {
    const summary: MailMessageSummary = await this.summary(ref);
    const detail: MailMessageDetail = await this.details.load(await this.account(ref.accountId), summary);
    const latest: MailMessageSummary = (await this.cache.getSummary(ref.accountId, ref.messageId)) ?? summary;
    return {
      ...latest,
      cc: detail.cc,
      replyTo: detail.replyTo,
      body: detail.body,
      attachments: detail.attachments,
      meetingLinks: detail.meetingLinks,
      invitationUid: detail.invitationUid,
      remoteImagesAllowed: await this.cache.isSenderTrusted(latest.from.address),
    };
  }

  public async markRead(request: MarkReadRequest): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(request);
    if (summary.isRead !== request.isRead) {
      await this.provider(await this.account(request.accountId)).setRead(summary, request.isRead);
      await this.cache.setRead(summary, request.isRead);
      await this.onChanged(request.accountId);
    }
    return true;
  }

  public async flag(request: FlagMessageRequest): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(request);
    if (summary.isFlagged !== request.isFlagged) {
      await this.provider(await this.account(request.accountId)).setFlagged(summary, request.isFlagged);
      await this.cache.setFlagged(summary, request.isFlagged);
      await this.onChanged(request.accountId);
    }
    return true;
  }

  /**
   * Moves a message to another folder of its account.
   * @param request The message and folder.
   * @returns Returns the message's id afterwards.
   */
  public async move(request: MoveMessageRequest): Promise<MailMessageId> {
    const summary: MailMessageSummary = await this.summary(request);
    await this.folderOf({ accountId: request.accountId, folderId: request.folderId });
    if (summary.folderId === request.folderId) {
      return summary.id;
    }
    const newId: MailMessageId = await this.provider(await this.account(request.accountId)).move(
      summary,
      request.folderId,
    );
    await this.cache.move(summary, newId, request.folderId);
    await this.onChanged(request.accountId);
    return newId;
  }

  public async archive(ref: MessageRef): Promise<MailMessageId> {
    const summary: MailMessageSummary = await this.summary(ref);
    const archive: MailFolder | undefined = await this.cache.folderByRole(ref.accountId, MailFolderRole.Archive);
    if (archive?.id === summary.folderId) {
      return summary.id;
    }
    const newId: MailMessageId = await this.provider(await this.account(ref.accountId)).archive(summary);
    await this.cache.move(summary, newId, archive?.id);
    await this.onChanged(ref.accountId);
    return newId;
  }

  /**
   * Deletes a message: to the Deleted folder, or for good when it is already there.
   * @param ref The message.
   * @returns Returns `true`.
   */
  public async delete(ref: MessageRef): Promise<boolean> {
    const summary: MailMessageSummary = await this.summary(ref);
    const provider: MailProvider = this.provider(await this.account(ref.accountId));
    const trash: MailFolder | undefined = await this.cache.folderByRole(ref.accountId, MailFolderRole.Trash);
    if (trash === undefined || trash.id === summary.folderId) {
      await provider.deletePermanently(summary);
      await this.cache.delete(summary);
    } else {
      const newId: MailMessageId = await provider.move(summary, trash.id);
      await this.cache.move(summary, newId, trash.id);
    }
    await this.onChanged(ref.accountId);
    return true;
  }

  /**
   * Sends a message. Only reached when the user pressed Send, or approved an agent's request.
   * @param mail What was written.
   * @returns Returns `true`.
   */
  public async send(mail: OutgoingMail): Promise<boolean> {
    const account: Account = await this.account(mail.accountId);
    await this.provider(account).send(mail, await this.original(mail));
    this.syncSoon();
    return true;
  }

  public async saveDraft(mail: OutgoingMail): Promise<MailMessageId> {
    const account: Account = await this.account(mail.accountId);
    const id: MailMessageId = await this.provider(account).saveDraft(mail, await this.original(mail));
    const drafts: MailFolder | undefined = await this.cache.folderByRole(account.id, MailFolderRole.Drafts);
    if (drafts !== undefined) {
      await this.synchronizer.syncFolder(account, drafts);
    }
    await this.onChanged(account.id);
    return id;
  }

  public async saveAttachment(request: AttachmentRequest): Promise<SavedAttachment> {
    const account: Account = await this.account(request.accountId);
    const summary: MailMessageSummary = await this.summary(request);
    const detail: MailMessageDetail = await this.details.load(account, summary);
    const attachment: MailAttachment | undefined = detail.attachments.find(
      (candidate: MailAttachment): boolean => candidate.id === request.attachmentId,
    );
    if (attachment === undefined) {
      throw new MailNotFoundError('There is no such attachment.');
    }
    const content: AttachmentContent = await this.provider(account).getAttachment(
      request.messageId,
      request.attachmentId,
    );
    return { fileName: await this.saver.save(attachment.name, content.bytes) };
  }

  /**
   * The text of the invitation (`.ics`) attached to a message.
   * @param ref The message.
   * @returns Returns the iCalendar text, as it came.
   */
  public async invitationText(ref: MessageRef): Promise<string> {
    const account: Account = await this.account(ref.accountId);
    const detail: MailMessageDetail = await this.details.load(account, await this.summary(ref));
    const invitation: MailAttachment | undefined = detail.attachments.find(isInvitationAttachment);
    if (invitation === undefined) {
      throw new MailNotFoundError('That message has no invitation attached.');
    }
    const content: AttachmentContent = await this.provider(account).getAttachment(ref.messageId, invitation.id);
    return new TextDecoder().decode(content.bytes);
  }

  /**
   * Sends an invitation reply from an account. Only reached when the user answered an invitation.
   * @param accountId The account the invitation came to.
   * @param reply The reply.
   */
  public async sendCalendarReply(accountId: AccountId, reply: CalendarReply): Promise<void> {
    await this.provider(await this.account(accountId)).sendCalendarReply(reply);
    this.syncSoon();
  }

  public async allowSenderImages(address: string): Promise<boolean> {
    await this.cache.trustSender(address, this.now());
    return true;
  }

  public async unreadCount(): Promise<number> {
    return this.cache.unreadInboxCount();
  }

  public async refresh(): Promise<boolean> {
    await this.syncNow();
    return true;
  }

  private async original(mail: OutgoingMail): Promise<MailMessageSummary | undefined> {
    if (mail.mode === ComposeMode.New || mail.original === undefined) {
      return undefined;
    }
    return this.summary({ accountId: mail.accountId, messageId: mail.original });
  }

  private async account(accountId: AccountId): Promise<Account> {
    const account: Account | undefined = await this.accounts.get(accountId);
    if (account === undefined) {
      throw new MailNotFoundError('That account is not connected.');
    }
    return account;
  }

  private async summary(ref: MessageRef): Promise<MailMessageSummary> {
    const summary: MailMessageSummary | undefined = await this.cache.getSummary(ref.accountId, ref.messageId);
    if (summary === undefined) {
      throw new MailNotFoundError('That message is not in Orbit’s copy of the mailbox.');
    }
    return summary;
  }

  private async folderOf(ref: MailFolderRef): Promise<MailFolder> {
    const folder: MailFolder | undefined = await this.cache.folder(ref);
    if (folder === undefined) {
      throw new MailNotFoundError('There is no such folder.');
    }
    return folder;
  }

  private provider(account: Account): MailProvider {
    return this.providers.for(account);
  }
}
