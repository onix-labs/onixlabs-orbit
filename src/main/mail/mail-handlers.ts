import { allowSenderImagesContract } from '@shared/ipc/contracts/allow-sender-images-contract';
import { archiveMailMessageContract } from '@shared/ipc/contracts/archive-mail-message-contract';
import { deleteMailMessageContract } from '@shared/ipc/contracts/delete-mail-message-contract';
import { flagMailMessageContract } from '@shared/ipc/contracts/flag-mail-message-contract';
import { getMailMessageContract } from '@shared/ipc/contracts/get-mail-message-contract';
import { getMailUnreadCountContract } from '@shared/ipc/contracts/get-mail-unread-count-contract';
import { listMailFoldersContract } from '@shared/ipc/contracts/list-mail-folders-contract';
import { listMailMessagesContract } from '@shared/ipc/contracts/list-mail-messages-contract';
import { markMailReadContract } from '@shared/ipc/contracts/mark-mail-read-contract';
import { moveMailMessageContract } from '@shared/ipc/contracts/move-mail-message-contract';
import { refreshMailContract } from '@shared/ipc/contracts/refresh-mail-contract';
import { saveMailAttachmentContract } from '@shared/ipc/contracts/save-mail-attachment-contract';
import { saveMailDraftContract } from '@shared/ipc/contracts/save-mail-draft-contract';
import { searchMailContract } from '@shared/ipc/contracts/search-mail-contract';
import { searchMailServerContract } from '@shared/ipc/contracts/search-mail-server-contract';
import { applyToMailContract } from '@shared/ipc/contracts/apply-to-mail-contract';
import { applyToMailFolderContract } from '@shared/ipc/contracts/apply-to-mail-folder-contract';
import { createMailFolderContract } from '@shared/ipc/contracts/create-mail-folder-contract';
import { getMailInlineImagesContract } from '@shared/ipc/contracts/get-mail-inline-images-contract';
import { getMailConversationContract } from '@shared/ipc/contracts/get-mail-conversation-contract';
import { unsubscribeMailContract } from '@shared/ipc/contracts/unsubscribe-mail-contract';
import { getMailSourceContract } from '@shared/ipc/contracts/get-mail-source-contract';
import type { InlineImage } from '@shared/mail/inline-image';
import { deleteMailFolderContract } from '@shared/ipc/contracts/delete-mail-folder-contract';
import { moveMailFolderContract } from '@shared/ipc/contracts/move-mail-folder-contract';
import { renameMailFolderContract } from '@shared/ipc/contracts/rename-mail-folder-contract';
import type { CreateFolderRequest } from '@shared/mail/create-folder-request';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import type { MoveFolderRequest } from '@shared/mail/move-folder-request';
import type { RenameFolderRequest } from '@shared/mail/rename-folder-request';
import type { FolderActionRequest } from '@shared/mail/folder-action-request';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
import { sendMailContract } from '@shared/ipc/contracts/send-mail-contract';
import { setMailLabelContract } from '@shared/ipc/contracts/set-mail-label-contract';
import { discardMailAttachmentContract } from '@shared/ipc/contracts/discard-mail-attachment-contract';
import { stageMailAttachmentContract } from '@shared/ipc/contracts/stage-mail-attachment-contract';
import { suggestMailAddressesContract } from '@shared/ipc/contracts/suggest-mail-addresses-contract';
import { autosaveMailDraftContract } from '@shared/ipc/contracts/autosave-mail-draft-contract';
import { discardMailDraftContract } from '@shared/ipc/contracts/discard-mail-draft-contract';
import { listUnsentMailContract } from '@shared/ipc/contracts/list-unsent-mail-contract';
import { loadOlderMailContract } from '@shared/ipc/contracts/load-older-mail-contract';
import type { AttachmentRequest } from '@shared/mail/attachment-request';
import type { FlagMessageRequest } from '@shared/mail/flag-message-request';
import type { ListMessagesRequest } from '@shared/mail/list-messages-request';
import type { LoadOlderRequest } from '@shared/mail/load-older-request';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MailSendResult } from '@shared/mail/mail-send-result';
import type { MarkReadRequest } from '@shared/mail/mark-read-request';
import type { MessageRef } from '@shared/mail/message-ref';
import type { MoveMessageRequest } from '@shared/mail/move-message-request';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { SavedAttachment } from '@shared/mail/saved-attachment';
import type { SearchMailRequest } from '@shared/mail/search-mail-request';
import type { ServerSearchResult } from '@shared/mail/server-search-result';
import type { BulkMailRequest } from '@shared/mail/bulk-mail-request';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { SenderRequest } from '@shared/mail/sender-request';
import type { SetLabelRequest } from '@shared/mail/set-label-request';
import type { StageAttachmentRequest } from '@shared/mail/stage-attachment-request';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { StagedAttachmentRef } from '@shared/mail/staged-attachment-ref';
import type { SuggestAddressesRequest } from '@shared/mail/suggest-addresses-request';
import type { DraftRef } from '@shared/mail/draft-ref';
import type { DraftSaveRequest } from '@shared/mail/draft-save-request';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { UnsentDraft } from '@shared/mail/unsent-draft';

import type { IpcRegistry } from '../ipc/ipc-registry';
import type { AppLogger } from '../logging/app-logger';
import { classifySendFailure } from './errors/classify-send-failure';
import type { MailService } from './mail-service';

/**
 * Answers the mail requests. Sending is only ever reached from the window's Send button.
 */
export class MailHandlers {
  public constructor(
    private readonly mail: MailService,
    private readonly logger: AppLogger,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(listMailFoldersContract, async (): Promise<ReadonlyArray<MailFolder>> => this.mail.listFolders());
    registry.handle(
      listMailMessagesContract,
      async (request: ListMessagesRequest): Promise<ReadonlyArray<MailMessageSummary>> =>
        this.mail.listMessages(request),
    );
    registry.handle(
      searchMailContract,
      async (request: SearchMailRequest): Promise<ReadonlyArray<MailMessageSummary>> => this.mail.search(request),
    );
    registry.handle(getMailMessageContract, async (request: MessageRef): Promise<MailMessage> =>
      this.mail.getMessage(request),
    );
    registry.handle(markMailReadContract, async (request: MarkReadRequest): Promise<boolean> =>
      this.mail.markRead(request),
    );
    registry.handle(flagMailMessageContract, async (request: FlagMessageRequest): Promise<boolean> =>
      this.mail.flag(request),
    );
    registry.handle(moveMailMessageContract, async (request: MoveMessageRequest): Promise<MailMessageId> =>
      this.mail.move(request),
    );
    registry.handle(archiveMailMessageContract, async (request: MessageRef): Promise<MailMessageId> =>
      this.mail.archive(request),
    );
    registry.handle(setMailLabelContract, async (request: SetLabelRequest): Promise<boolean> =>
      this.mail.setLabel(request),
    );
    registry.handle(stageMailAttachmentContract, async (request: StageAttachmentRequest): Promise<StagedAttachment> =>
      Promise.resolve(this.mail.stageAttachment(request)),
    );
    registry.handle(discardMailAttachmentContract, async (request: StagedAttachmentRef): Promise<boolean> =>
      Promise.resolve(this.mail.discardAttachment(request.id)),
    );
    registry.handle(
      suggestMailAddressesContract,
      async (request: SuggestAddressesRequest): Promise<ReadonlyArray<MailAddress>> =>
        this.mail.suggestAddresses(request),
    );
    registry.handle(autosaveMailDraftContract, async (request: DraftSaveRequest): Promise<DraftSaveResult> =>
      this.mail.autosaveDraft(request),
    );
    registry.handle(discardMailDraftContract, async (draft: DraftRef): Promise<boolean> =>
      this.mail.discardDraft(draft),
    );
    registry.handle(listUnsentMailContract, async (): Promise<ReadonlyArray<UnsentDraft>> => this.mail.listUnsent());
    registry.handle(loadOlderMailContract, async (request: LoadOlderRequest): Promise<LoadOlderResult> =>
      this.mail.loadOlder(request),
    );
    registry.handle(searchMailServerContract, async (request: SearchMailRequest): Promise<ServerSearchResult> =>
      this.mail.searchServer(request),
    );
    registry.handle(applyToMailContract, async (request: BulkMailRequest): Promise<BulkMailResult> =>
      this.mail.applyToMany(request),
    );
    registry.handle(applyToMailFolderContract, async (request: FolderActionRequest): Promise<FolderActionResult> =>
      this.mail.applyToFolder(request),
    );
    registry.handle(unsubscribeMailContract, async (ref: MessageRef): Promise<boolean> => this.mail.unsubscribe(ref));
    registry.handle(getMailSourceContract, async (ref: MessageRef): Promise<string> => this.mail.source(ref));
    registry.handle(getMailConversationContract, async (ref: MessageRef): Promise<ReadonlyArray<MailMessageSummary>> =>
      this.mail.conversation(ref),
    );
    registry.handle(getMailInlineImagesContract, async (ref: MessageRef): Promise<ReadonlyArray<InlineImage>> =>
      this.mail.inlineImages(ref),
    );
    registry.handle(createMailFolderContract, async (request: CreateFolderRequest): Promise<boolean> =>
      this.mail.createFolder(request),
    );
    registry.handle(renameMailFolderContract, async (request: RenameFolderRequest): Promise<boolean> =>
      this.mail.renameFolder(request),
    );
    registry.handle(moveMailFolderContract, async (request: MoveFolderRequest): Promise<boolean> =>
      this.mail.moveFolder(request),
    );
    registry.handle(deleteMailFolderContract, async (folder: MailFolderRef): Promise<boolean> =>
      this.mail.deleteFolder(folder),
    );
    registry.handle(deleteMailMessageContract, async (request: MessageRef): Promise<boolean> =>
      this.mail.delete(request),
    );
    registry.handle(sendMailContract, async (mail: OutgoingMail): Promise<MailSendResult> => this.send(mail));
    registry.handle(saveMailDraftContract, async (mail: OutgoingMail): Promise<MailMessageId> =>
      this.mail.saveDraft(mail),
    );
    registry.handle(saveMailAttachmentContract, async (request: AttachmentRequest): Promise<SavedAttachment> =>
      this.mail.saveAttachment(request),
    );
    registry.handle(allowSenderImagesContract, async (request: SenderRequest): Promise<boolean> =>
      this.mail.allowSenderImages(request.address),
    );
    registry.handle(refreshMailContract, async (): Promise<boolean> => this.mail.refresh());
    registry.handle(getMailUnreadCountContract, async (): Promise<number> => this.mail.unreadCount());
  }

  // A failed send is answered, not thrown, so the window keeps the message and says why.
  private async send(mail: OutgoingMail): Promise<MailSendResult> {
    try {
      await this.mail.send(mail);
      return { isSent: true };
    } catch (error: unknown) {
      this.logger.warn('mail', 'Sending a message failed.', error);
      return { isSent: false, failure: classifySendFailure(error) };
    }
  }
}
