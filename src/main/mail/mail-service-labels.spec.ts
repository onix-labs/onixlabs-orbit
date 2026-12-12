import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountPasswordStore } from '../accounts/account-password-store';
import { AccountStore } from '../accounts/account-store';
import { AccountTokenStore } from '../accounts/account-token-store';
import { OAuthClient } from '../accounts/oauth/oauth-client';
import { OrbitAccountDirectory } from '../accounts/orbit-account-directory';
import { SignInSettingsStore } from '../accounts/sign-in-settings-store';
import { OrbitEvents } from '../events/orbit-events';
import { ScriptedHttpClient } from '../net/scripted-http-client';
import { SecretStore } from '../secrets/secret-store';
import type { InProcessDatabase } from '../storage/in-process-database';
import { asAccountId } from '../testing/as-account-id';
import { asFolderId } from '../testing/as-folder-id';
import { asMessageId } from '../testing/as-message-id';
import { asThreadId } from '../testing/as-thread-id';
import { createMailTestDatabase } from '../testing/create-mail-test-database';
import { createSilentLogger } from '../testing/create-silent-logger';
import { MaskingEncryption } from '../testing/masking-encryption';
import { AttachmentSaver } from './attachments/attachment-saver';
import { AttachmentStaging } from './compose/attachment-staging';
import { createStagedAttachmentId } from './compose/create-staged-attachment-id';
import { MailContactStore } from './contacts/mail-contact-store';
import { LocalDraftStore } from './compose/local-draft-store';
import { MailCacheStore } from './cache/mail-cache-store';
import type { CalendarMessage } from './cross-part/calendar-message';
import { MailUnsupportedError } from './errors/mail-unsupported-error';
import { MailService } from './mail-service';
import { MessageDetailLoader } from './message-detail-loader';
import { NewMailAnnouncer } from './new-mail-announcer';
import type { AttachmentContent } from './providers/attachment-content';
import type { FetchedMessage } from './providers/fetched-message';
import type { FolderSyncPage } from './providers/folder-sync-page';
import type { OlderPage } from './providers/older-page';
import type { SearchHits } from './providers/search-hits';
import { MailFolderModel } from './providers/mail-folder-model';
import { MailProvider } from './providers/mail-provider';
import { MailProviderFactory } from './providers/mail-provider-factory';
import { MailProviderRegistry } from './providers/mail-provider-registry';
import { MailSynchronizer } from './sync/mail-synchronizer';

const gmail: Account = {
  id: asAccountId('account-gmail'),
  provider: AccountProvider.Google,
  email: 'ada@gmail.example',
  displayName: 'Ada',
  capabilities: [AccountCapability.Mail],
};
const inbox: MailFolderId = asFolderId('INBOX');
const work: MailFolderId = asFolderId('Label_1');
const all: MailFolderId = asFolderId('orbit-all-mail');
const trash: MailFolderId = asFolderId('TRASH');
const sent: MailFolderId = asFolderId('SENT');

/** A Gmail-like account in memory: each message carries a set of labels. */
class LabelledProvider extends MailProvider {
  public readonly labels: Map<MailMessageId, Set<MailFolderId>> = new Map<MailMessageId, Set<MailFolderId>>([
    [asMessageId('m1'), new Set<MailFolderId>([inbox, work, all])],
  ]);

  public override get folderModel(): MailFolderModel {
    return MailFolderModel.Labels;
  }

  public async listFolders(): Promise<ReadonlyArray<MailFolder>> {
    const folder: (id: MailFolderId, role: MailFolderRole, name: string) => MailFolder = (
      id: MailFolderId,
      role: MailFolderRole,
      name: string,
    ): MailFolder => ({ accountId: gmail.id, id, role, name, unreadCount: 0, totalCount: 0 });
    return Promise.resolve([
      folder(inbox, MailFolderRole.Inbox, 'Inbox'),
      folder(sent, MailFolderRole.Sent, 'Sent'),
      folder(all, MailFolderRole.All, 'All Mail'),
      folder(trash, MailFolderRole.Trash, 'Bin'),
      folder(work, MailFolderRole.Other, 'Work'),
    ]);
  }

  public async syncFolder(folder: MailFolder, _cursor: string | undefined): Promise<FolderSyncPage> {
    const inFolder: Array<MailMessageId> = [...this.labels.entries()]
      .filter(([, labels]: [MailMessageId, Set<MailFolderId>]): boolean => labels.has(folder.id))
      .map(([id]: [MailMessageId, Set<MailFolderId>]): MailMessageId => id);
    return Promise.resolve({
      changed: inFolder.map((id: MailMessageId): MailMessageSummary => summaryOf(id, folder.id)),
      removed: [],
      replacesAll: true,
      cursor: 'c',
      hasMore: false,
      folderIdsOf: new Map<MailMessageId, ReadonlyArray<MailFolderId>>(
        inFolder.map((id: MailMessageId): [MailMessageId, ReadonlyArray<MailFolderId>] => [
          id,
          [...(this.labels.get(id) ?? [])],
        ]),
      ),
    });
  }

  public async fetchOlder(
    _folder: MailFolder,
    _cursor: string | undefined,
    _before: string | undefined,
  ): Promise<OlderPage> {
    return Promise.resolve({ messages: [], cursor: undefined });
  }

  public async searchServer(): Promise<SearchHits> {
    return Promise.resolve({ messages: [] });
  }

  public async getMessage(summary: MailMessageSummary): Promise<FetchedMessage> {
    return Promise.resolve({
      summary,
      cc: [],
      replyTo: [],
      body: { kind: MailBodyKind.Text, content: 'Hi' },
      attachments: [],
    });
  }

  public async getAttachment(_messageId: MailMessageId, _attachmentId: MailAttachmentId): Promise<AttachmentContent> {
    return Promise.reject(new Error('No attachments.'));
  }

  public async send(_mail: OutgoingMail, _original: MailMessageSummary | undefined): Promise<void> {
    await Promise.resolve();
  }

  public async sendCalendarMessage(_message: CalendarMessage): Promise<void> {
    await Promise.resolve();
  }

  public async saveDraft(_mail: OutgoingMail, _original: MailMessageSummary | undefined): Promise<MailMessageId> {
    return Promise.resolve(asMessageId('draft-1'));
  }

  public async move(
    message: MailMessageSummary,
    destination: MailFolderId,
    source?: MailFolderId,
  ): Promise<MailMessageId> {
    const labels: Set<MailFolderId> = this.labels.get(message.id) ?? new Set<MailFolderId>();
    if (destination === trash) {
      this.labels.set(message.id, new Set<MailFolderId>([trash]));
    } else {
      if (source !== undefined && source !== all) {
        labels.delete(source);
      }
      labels.add(destination);
    }
    return Promise.resolve(message.id);
  }

  public async updateDraft(
    draftId: MailMessageId,
    _mail: OutgoingMail,
    _original: MailMessageSummary | undefined,
  ): Promise<MailMessageId> {
    return Promise.resolve(draftId);
  }

  public async deleteDraft(_draftId: MailMessageId): Promise<void> {
    await Promise.resolve();
  }

  public async archive(message: MailMessageSummary): Promise<MailMessageId> {
    this.labels.get(message.id)?.delete(inbox);
    return Promise.resolve(message.id);
  }

  public override async setLabel(message: MailMessageSummary, label: MailFolderId, isApplied: boolean): Promise<void> {
    const labels: Set<MailFolderId> | undefined = this.labels.get(message.id);
    if (isApplied) {
      labels?.add(label);
    } else {
      labels?.delete(label);
    }
    await Promise.resolve();
  }

  public async setRead(_message: MailMessageSummary, _isRead: boolean): Promise<void> {
    await Promise.resolve();
  }

  public async setFlagged(_message: MailMessageSummary, _isFlagged: boolean): Promise<void> {
    await Promise.resolve();
  }

  public async deletePermanently(message: MailMessageSummary): Promise<void> {
    this.labels.delete(message.id);
    await Promise.resolve();
  }
}

function summaryOf(id: MailMessageId, folderId: MailFolderId): MailMessageSummary {
  return {
    accountId: gmail.id,
    id,
    folderId,
    threadId: asThreadId(`thread-${id}`),
    from: { name: 'Sam', address: 'sam@example.com' },
    to: [],
    subject: 'Plans for Friday',
    preview: 'Hi',
    receivedAt: '2026-11-20T08:00:00.000Z',
    isRead: false,
    isFlagged: false,
    hasAttachments: false,
  };
}

class OneProvider extends MailProviderFactory {
  public constructor(private readonly provider: MailProvider) {
    super();
  }

  public create(_account: Account): MailProvider {
    return this.provider;
  }
}

class NoSaver extends AttachmentSaver {
  public async save(fileName: string, _bytes: Uint8Array): Promise<string> {
    return Promise.resolve(fileName);
  }

  public pathOf(fileName: string): string {
    return fileName;
  }
}

describe('MailService with Gmail labels', (): void => {
  let service: MailService;
  let provider: LabelledProvider;

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = await createMailTestDatabase();
    const now: () => number = (): number => 1_000;
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    const accounts: AccountStore = new AccountStore(database);
    await accounts.save(gmail, 1);
    const directory: OrbitAccountDirectory = new OrbitAccountDirectory(
      accounts,
      new AccountTokenStore(secrets),
      new AccountPasswordStore(secrets),
      new SignInSettingsStore(database, secrets, undefined),
      new OAuthClient(new ScriptedHttpClient(), now),
      now,
    );
    const cache: MailCacheStore = new MailCacheStore(database);
    await cache.open();
    provider = new LabelledProvider();
    const providers: MailProviderRegistry = new MailProviderRegistry(new OneProvider(provider));
    const loader: MessageDetailLoader = new MessageDetailLoader(cache, providers, now);
    const contacts: MailContactStore = new MailContactStore(database, now);
    const synchronizer: MailSynchronizer = new MailSynchronizer(
      accounts,
      cache,
      providers,
      new NewMailAnnouncer(loader, new OrbitEvents((): void => undefined), createSilentLogger(), now),
      async (_accountId: AccountId): Promise<void> => Promise.resolve(),
      createSilentLogger(),
      now,
      contacts,
    );
    service = new MailService(
      directory,
      cache,
      providers,
      loader,
      synchronizer,
      new NoSaver(),
      async (): Promise<void> => synchronizer.syncAll(),
      (): void => undefined,
      async (_accountId: AccountId | undefined): Promise<void> => Promise.resolve(),
      now,
      new AttachmentStaging(createStagedAttachmentId, now),
      contacts,
      new LocalDraftStore(database),
      createSilentLogger(),
    );
    await synchronizer.syncAccount(gmail);
  });

  async function idsIn(folderId: MailFolderId): Promise<ReadonlyArray<string>> {
    return (await service.listMessages({ folder: { accountId: gmail.id, folderId }, limit: 10 })).map(
      (message: MailMessageSummary): string => message.id,
    );
  }

  it('shows a message with two labels under both, and names its labels', async (): Promise<void> => {
    expect(await idsIn(inbox)).toEqual(['m1']);
    expect(await idsIn(work)).toEqual(['m1']);
    const message: MailMessage = await service.getMessage({ accountId: gmail.id, messageId: asMessageId('m1') });
    expect(message.labelIds).toEqual([inbox, all, work]);
  });

  it('archives into All Mail, keeping the other label', async (): Promise<void> => {
    await service.archive({ accountId: gmail.id, messageId: asMessageId('m1') });

    expect(await idsIn(inbox)).toEqual([]);
    expect(await idsIn(work)).toEqual(['m1']);
    expect(await idsIn(all)).toEqual(['m1']);
    expect((await service.search({ query: 'Friday', limit: 10 })).length).toBe(1);
  });

  it('moves from one label to another, leaving the inbox alone', async (): Promise<void> => {
    await service.move({ accountId: gmail.id, messageId: asMessageId('m1'), folderId: sent, fromFolderId: work });

    expect(await idsIn(inbox)).toEqual(['m1']);
    expect(await idsIn(work)).toEqual([]);
    expect(await idsIn(sent)).toEqual(['m1']);
  });

  it('bins a message out of every label', async (): Promise<void> => {
    await service.delete({ accountId: gmail.id, messageId: asMessageId('m1') });

    expect(await idsIn(inbox)).toEqual([]);
    expect(await idsIn(work)).toEqual([]);
    expect(await idsIn(trash)).toEqual(['m1']);
  });

  it('takes a label off and puts it back', async (): Promise<void> => {
    await service.setLabel({ accountId: gmail.id, messageId: asMessageId('m1'), folderId: work, isApplied: false });
    expect(await idsIn(work)).toEqual([]);
    expect(provider.labels.get(asMessageId('m1'))?.has(work)).toBe(false);

    await service.setLabel({ accountId: gmail.id, messageId: asMessageId('m1'), folderId: work, isApplied: true });

    expect(await idsIn(work)).toEqual(['m1']);
  });

  it('refuses to label a message with a system folder such as Bin', async (): Promise<void> => {
    await expect(
      service.setLabel({ accountId: gmail.id, messageId: asMessageId('m1'), folderId: trash, isApplied: true }),
    ).rejects.toBeInstanceOf(MailUnsupportedError);
    expect(provider.labels.get(asMessageId('m1'))?.has(trash)).toBe(false);
  });
});
