import { pretendAccount } from '@shared/accounts/pretend-account';
import type { AccountId } from '@shared/accounts/account-id';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';

import { AccountPasswordStore } from '../accounts/account-password-store';
import { AccountStore } from '../accounts/account-store';
import { AccountTokenStore } from '../accounts/account-token-store';
import { OAuthClient } from '../accounts/oauth/oauth-client';
import { OrbitAccountDirectory } from '../accounts/orbit-account-directory';
import { SignInSettingsStore } from '../accounts/sign-in-settings-store';
import { OrbitEvents } from '../events/orbit-events';
import { AttachmentSaver } from '../mail/attachments/attachment-saver';
import { AttachmentStaging } from '../mail/compose/attachment-staging';
import { createStagedAttachmentId } from '../mail/compose/create-staged-attachment-id';
import { MailContactStore } from '../mail/contacts/mail-contact-store';
import { LocalDraftStore } from '../mail/compose/local-draft-store';
import { MailCacheStore } from '../mail/cache/mail-cache-store';
import { MailService } from '../mail/mail-service';
import { MessageDetailLoader } from '../mail/message-detail-loader';
import { NewMailAnnouncer } from '../mail/new-mail-announcer';
import { OrbitMailProviderFactory } from '../mail/orbit-mail-provider-factory';
import { MailProviderRegistry } from '../mail/providers/mail-provider-registry';
import { MailSynchronizer } from '../mail/sync/mail-synchronizer';
import { ScriptedHttpClient } from '../net/scripted-http-client';
import { SecretStore } from '../secrets/secret-store';
import type { InProcessDatabase } from '../storage/in-process-database';
import { createMailTestDatabase } from './create-mail-test-database';
import { createSilentLogger } from './create-silent-logger';
import { MaskingEncryption } from './masking-encryption';

class RecordingSaver extends AttachmentSaver {
  public readonly saved: Array<string> = [];

  public async save(fileName: string, _bytes: Uint8Array): Promise<string> {
    this.saved.push(fileName);
    return Promise.resolve(fileName);
  }
}

/**
 * The mail part wired together over an in-memory database and the pretend account, for tests.
 */
export class MailTestRig {
  private constructor(
    public readonly cache: MailCacheStore,
    public readonly synchronizer: MailSynchronizer,
    public readonly service: MailService,
    public readonly events: ReadonlyArray<OrbitEvent>,
    public readonly changes: ReadonlyArray<AccountId | undefined>,
    public readonly saver: RecordingSaver,
  ) {}

  /**
   * @param olderCount Older messages for the pretend inbox, for a long mailbox.
   * @returns Returns the rig.
   */
  public static async create(olderCount: number = 0): Promise<MailTestRig> {
    const database: InProcessDatabase = await createMailTestDatabase();
    const start: number = Date.parse('2026-11-20T09:00:00.000Z');
    const now: () => number = (): number => start;
    const secrets: SecretStore = new SecretStore(database, new MaskingEncryption());
    const accounts: AccountStore = new AccountStore(database);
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
    const providers: MailProviderRegistry = new MailProviderRegistry(
      new OrbitMailProviderFactory(
        new ScriptedHttpClient(),
        directory,
        new PretendMailbox(pretendAccount, new Date(start), olderCount),
        now,
      ),
    );
    const events: OrbitEvents = new OrbitEvents((): void => undefined);
    const loader: MessageDetailLoader = new MessageDetailLoader(cache, providers, now);
    const changes: Array<AccountId | undefined> = [];
    const contacts: MailContactStore = new MailContactStore(database, now);
    const synchronizer: MailSynchronizer = new MailSynchronizer(
      accounts,
      cache,
      providers,
      new NewMailAnnouncer(loader, events, createSilentLogger(), now),
      async (accountId: AccountId): Promise<void> => {
        changes.push(accountId);
        await Promise.resolve();
      },
      createSilentLogger(),
      now,
      contacts,
    );
    const saver: RecordingSaver = new RecordingSaver();
    const service: MailService = new MailService(
      directory,
      cache,
      providers,
      loader,
      synchronizer,
      saver,
      async (): Promise<void> => synchronizer.syncAll(),
      (): void => undefined,
      async (accountId: AccountId | undefined): Promise<void> => {
        changes.push(accountId);
        await Promise.resolve();
      },
      now,
      new AttachmentStaging(createStagedAttachmentId, now),
      contacts,
      new LocalDraftStore(database),
      createSilentLogger(),
    );
    const posted: Array<OrbitEvent> = [];
    events.listen(undefined, (event: OrbitEvent): void => {
      posted.push(event);
    });
    return new MailTestRig(cache, synchronizer, service, posted, changes, saver);
  }
}
