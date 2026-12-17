import { IncomingMailLinks } from './links/incoming-mail-links';
import { ElectronMailLinkComposer } from './links/electron-mail-link-composer';
import type { DefaultBrowserState } from '@shared/browser/default-browser-state';
import { getDefaultMailAppContract } from '@shared/ipc/contracts/get-default-mail-app-contract';
import { makeDefaultMailAppContract } from '@shared/ipc/contracts/make-default-mail-app-contract';
import { MailScheduledStore } from './outbox/mail-scheduled-store';
import { MailSnoozeStore } from './outbox/mail-snooze-store';
import { MailLaterHandlers } from './outbox/mail-later-handlers';
import { ConnectionState } from './outbox/connection-state';
import { MailOutboxStore } from './outbox/mail-outbox-store';
import { MailStorageSettingsStore } from './outbox/mail-storage-settings-store';
import { MailStorageHandlers } from './outbox/mail-storage-handlers';
import { mailOutboxRefusedContract } from '@shared/ipc/contracts/mail-outbox-refused-contract';
import { ElectronAttachmentViewer } from '../files/electron-attachment-viewer';
import { ShellFileOpener } from '../files/shell-file-opener';
import { MailAttachmentHandlers } from './attachments/mail-attachment-handlers';
import { AttachmentTransfers } from './attachments/attachment-transfers';
import { ElectronSaveLocationPicker } from './attachments/electron-save-location-picker';
import { HttpOneClickUnsubscriber } from './unsubscribe/http-one-click-unsubscriber';
import { ElectronMailPrinter } from './printing/electron-mail-printer';
import { MailPrintHandlers } from './printing/mail-print-handlers';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { Account } from '@shared/accounts/account';
import type { AccountId } from '@shared/accounts/account-id';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import { accountsChangedContract } from '@shared/ipc/contracts/accounts-changed-contract';
import { mailChangedContract } from '@shared/ipc/contracts/mail-changed-contract';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { MenuCommand } from '@shared/menus/menu-command';
import { app } from 'electron';

import { AccountManager } from '../accounts/account-manager';
import { AccountPasswordStore } from '../accounts/account-password-store';
import { AccountStore } from '../accounts/account-store';
import { AccountTokenStore } from '../accounts/account-token-store';
import { AccountsHandlers } from '../accounts/accounts-handlers';
import { ImapLinks } from './imap/imap-links';
import { LiveMailServerCheck } from './imap/live-mail-server-check';
import { MailServerAccounts } from './imap/mail-server-accounts';
import { MailServerHandlers } from './imap/mail-server-handlers';
import { MailServerSettingsStore } from './imap/mail-server-settings-store';
import { CalDavAccounts } from '../accounts/caldav/caldav-accounts';
import { CalDavAddressFinder } from '../accounts/caldav/caldav-address-finder';
import { CalDavHandlers } from '../accounts/caldav/caldav-handlers';
import { CalDavServerSettingsStore } from '../accounts/caldav/caldav-server-settings-store';
import { DnsServiceRecordLookup } from '../accounts/caldav/dns-service-record-lookup';
import { LiveCalDavServerCheck } from '../accounts/caldav/live-caldav-server-check';
import { FetchHttpClient as CalendarFetchHttpClient } from '../calendar/http/fetch-http-client';
import { CalDavCalendarProvider } from '../calendar/providers/caldav/caldav-calendar-provider';
import { StoredCalDavServerSource } from '../calendar/providers/caldav/stored-caldav-server-source';
import { IdSource } from '../calendar/support/id-source';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { builtInMicrosoftClientId } from '../accounts/built-in-microsoft-client-id';
import { createAccountId } from '../accounts/create-account-id';
import { ICloudCredentialCheck } from '../accounts/icloud/icloud-credential-check';
import { iCloudEndpointFor } from '../accounts/icloud/icloud-endpoint-for';
import { NodeLoopbackServer } from '../accounts/oauth/node-loopback-server';
import { OAuthClient } from '../accounts/oauth/oauth-client';
import { OAuthSignIn } from '../accounts/oauth/oauth-sign-in';
import { OrbitAccountDirectory } from '../accounts/orbit-account-directory';
import { SignInSettingsStore } from '../accounts/sign-in-settings-store';
import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import { AppMenuSection } from '../menus/app-menu-section';
import { FetchHttpClient } from '../net/fetch-http-client';
import type { HttpClient } from '../net/http-client';
import { RetryingHttpClient } from '../net/retrying-http-client';
import { sleep } from '../net/sleep';
import { ExternalUrlPolicy } from '../security/external-url-policy';
import { ShellExternalOpener } from '../security/shell-external-opener';
import type { Migration } from '../storage/migration';
import { XattrFileQuarantine } from '../security/xattr-file-quarantine';
import { registerCalendarMailActions } from './actions/register-calendar-mail-actions';
import { registerMailActions } from './actions/register-mail-actions';
import { registerShowMessageAction } from './actions/register-show-message-action';
import { FolderAttachmentSaver } from './attachments/folder-attachment-saver';
import { MailCacheStore } from './cache/mail-cache-store';
import { MailContactStore } from './contacts/mail-contact-store';
import { AttachmentStaging } from './compose/attachment-staging';
import { ComposeSettingsStore } from './compose/compose-settings-store';
import { createStagedAttachmentId } from './compose/create-staged-attachment-id';
import { LocalDraftStore } from './compose/local-draft-store';
import { MailSignatureHandlers } from './compose/mail-signature-handlers';
import { MailSignatureStore } from './compose/mail-signature-store';
import { MailCopies } from './cross-part/mail-copies';
import { MessageLocator } from './cross-part/message-locator';
import { MailCrossPartHandlers } from './cross-part/mail-cross-part-handlers';
import { MailInvitations } from './cross-part/mail-invitations';
import type { MailSearchMode } from './cache/mail-search-mode';
import { MailHandlers } from './mail-handlers';
import { MailboxSettingsFactory } from './mailbox-settings/mailbox-settings-factory';
import { MailboxSettingsHandlers } from './mailbox-settings/mailbox-settings-handlers';
import { MailboxSettingsService } from './mailbox-settings/mailbox-settings-service';
import { mailMigrations } from './mail-migrations';
import { pretendOlderCount } from './pretend/pretend-older-count';
import { MailService } from './mail-service';
import { MessageDetailLoader } from './message-detail-loader';
import { NewMailAnnouncer } from './new-mail-announcer';
import { OrbitMailProviderFactory } from './orbit-mail-provider-factory';
import { MailProviderRegistry } from './providers/mail-provider-registry';
import { MailSynchronizer } from './sync/mail-synchronizer';
import { NodeSyncTimer } from './sync/node-sync-timer';
import { SyncScheduler } from './sync/sync-scheduler';
import { ElectronActivityWatch } from './sync/electron-activity-watch';
import { MailSyncPace } from './sync/mail-sync-pace';
import { ElectronMailNotifier } from './notifications/electron-mail-notifier';
import { ElectronMailOpener } from './notifications/electron-mail-opener';
import { MailNotificationHandlers } from './notifications/mail-notification-handlers';
import { MailNotificationSettingsStore } from './notifications/mail-notification-settings-store';
import { NewMailNotifications } from './notifications/new-mail-notifications';
import type { AppBadge } from '../dock/app-badge';
import type { MailNotificationSettings } from '@shared/mail/mail-notification-settings';

/** About every three minutes, give or take a fifth. */
const syncIntervalMilliseconds: number = 3 * 60_000;
/** The first sync waits for the window to settle. */
const firstSyncDelayMilliseconds: number = 1500;

/**
 * The mail part, which also owns account sign-in: it provides the account directory that calendar
 * and to-dos use, so it starts before them.
 */
export class MailModule extends FeatureModule {
  public readonly name: string = 'mail';
  public readonly migrations: ReadonlyArray<Migration> = mailMigrations;
  private scheduler: SyncScheduler | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const now: () => number = (): number => Date.now();
    const http: HttpClient = new RetryingHttpClient(new FetchHttpClient(), sleep, now);
    const accounts: AccountStore = new AccountStore(context.database);
    const tokens: AccountTokenStore = new AccountTokenStore(context.secrets);
    const passwords: AccountPasswordStore = new AccountPasswordStore(context.secrets);
    const signInSettings: SignInSettingsStore = new SignInSettingsStore(
      context.database,
      context.secrets,
      builtInMicrosoftClientId,
    );
    const oauth: OAuthClient = new OAuthClient(http, now);
    const directory: OrbitAccountDirectory = new OrbitAccountDirectory(
      accounts,
      tokens,
      passwords,
      signInSettings,
      oauth,
      now,
    );
    context.accounts.provide(directory);
    const manager: AccountManager = new AccountManager(
      accounts,
      tokens,
      passwords,
      new ICloudCredentialCheck(
        http,
        iCloudEndpointFor(context.appInfo.isPackaged, process.env['ORBIT_ICLOUD_CALDAV_URL']),
      ),
      signInSettings,
      directory,
      new OAuthSignIn(new NodeLoopbackServer(), new ShellExternalOpener(), new ExternalUrlPolicy(), oauth),
      oauth,
      createAccountId,
      now,
      context.logger,
    );

    const mailServers: MailServerSettingsStore = new MailServerSettingsStore(context.database);
    const calDavServers: CalDavServerSettingsStore = new CalDavServerSettingsStore(context.database);
    const cache: MailCacheStore = new MailCacheStore(context.database);
    const mode: MailSearchMode = await cache.open();
    context.logger.info('mail', `Mail search uses ${mode}.`);
    const providers: MailProviderRegistry = new MailProviderRegistry(
      new OrbitMailProviderFactory(
        http,
        directory,
        new PretendMailbox(pretendAccount, new Date(), pretendOlderCount(context.appInfo.isPackaged)),
        now,
        // For trying Orbit offline in development and its tests; a packaged Orbit never reads it.
        (): boolean => !context.appInfo.isPackaged && process.env['ORBIT_PRETEND_OFFLINE'] === '1',
        new ImapLinks(
          directory,
          mailServers,
          iCloudEndpointFor(context.appInfo.isPackaged, process.env['ORBIT_ICLOUD_CALDAV_URL']).isTestServer,
        ),
        // A mail server's inbox changed (IMAP IDLE): new mail shows at once, not at the next check.
        (): void => {
          this.scheduler?.requestSoon();
        },
        context.logger,
      ),
    );
    const contacts: MailContactStore = new MailContactStore(context.database, now);
    const localDrafts: LocalDraftStore = new LocalDraftStore(context.database);
    const details: MessageDetailLoader = new MessageDetailLoader(cache, providers, now);
    const notificationSettings: MailNotificationSettingsStore = new MailNotificationSettingsStore(context.database);
    const badge: AppBadge = context.badges.share();
    // The Dock count follows the inboxes' unread total, from here, so it is right with no window open.
    const showBadge: (unreadCount: number) => Promise<void> = async (unreadCount: number): Promise<void> => {
      const settings: MailNotificationSettings = await notificationSettings.read();
      badge.show(settings.isDockCountShown ? unreadCount : 0, false);
    };
    const connection: ConnectionState = new ConnectionState();
    const scheduledStore: MailScheduledStore = new MailScheduledStore(context.database);
    const snoozeStore: MailSnoozeStore = new MailSnoozeStore(context.database);
    const composeSettings: ComposeSettingsStore = new ComposeSettingsStore(context.database);
    const outboxStore: MailOutboxStore = new MailOutboxStore(context.database, now);
    const publishChange: (accountId: AccountId | undefined) => Promise<void> = async (
      accountId: AccountId | undefined,
    ): Promise<void> => {
      const unreadCount: number = await cache.unreadInboxCount();
      context.events.publish(mailChangedContract, {
        accountId,
        unreadCount,
        isOffline: connection.isOffline,
        waiting: await outboxStore.countWaiting(now()),
      });
      await showBadge(unreadCount);
    };
    connection.onChange((): void => {
      void publishChange(undefined);
    });
    const mailOpener: ElectronMailOpener = new ElectronMailOpener(context.windows, context.events, context.logger);
    const notifications: NewMailNotifications = new NewMailNotifications(
      async (): Promise<MailNotificationSettings> => notificationSettings.read(),
      new ElectronMailNotifier(),
      mailOpener,
      context.logger,
    );
    const synchronizer: MailSynchronizer = new MailSynchronizer(
      accounts,
      cache,
      providers,
      new NewMailAnnouncer(details, context.orbitEvents, context.logger, now),
      publishChange,
      context.logger,
      now,
      contacts,
      async (account: Account, folder: MailFolder, messages: ReadonlyArray<MailMessageSummary>): Promise<void> =>
        notifications.arrived(account, folder, messages),
      connection,
      async (account: Account, inbox: MailFolder): Promise<void> => service.fetchAhead(account, inbox),
    );
    const scheduler: SyncScheduler = new SyncScheduler(
      new NodeSyncTimer(),
      // What waited offline goes first, so a sync never undoes it on screen.
      async (): Promise<void> => {
        await service.runOutbox();
        await service.wakeSnoozed();
        await synchronizer.syncAll();
        await service.trimDownloads();
      },
      syncIntervalMilliseconds,
      Math.random,
      context.logger,
    );
    this.scheduler = scheduler;
    new ElectronActivityWatch().start(new MailSyncPace(scheduler, now));
    const saver: FolderAttachmentSaver = new FolderAttachmentSaver(
      (): string => app.getPath('downloads'),
      new XattrFileQuarantine(process.platform, context.logger),
    );
    const service: MailService = new MailService(
      directory,
      cache,
      providers,
      details,
      synchronizer,
      saver,
      async (): Promise<void> => scheduler.runNow(),
      (): void => {
        scheduler.requestSoon();
      },
      publishChange,
      now,
      new AttachmentStaging(createStagedAttachmentId, now),
      contacts,
      localDrafts,
      context.logger,
      new HttpOneClickUnsubscriber(http),
      new ShellFileOpener(),
      new ElectronAttachmentViewer(),
      new XattrFileQuarantine(process.platform, context.logger),
      {
        store: outboxStore,
        connection,
        refused: (text: string): void => {
          context.events.publish(mailOutboxRefusedContract, { text });
        },
        wakeIn: (milliseconds: number): void => {
          scheduler.wakeIn(milliseconds);
        },
        scheduled: scheduledStore,
        snoozes: snoozeStore,
      },
      new MailStorageSettingsStore(context.database),
    );

    const signatures: MailSignatureStore = new MailSignatureStore(context.database);
    manager.onRemoved(async (accountId: AccountId): Promise<void> => {
      await cache.clearAccount(accountId);
      await signatures.forget(accountId);
      await localDrafts.forgetAccount(accountId);
      await outboxStore.forgetAccount(accountId);
      await scheduledStore.forgetAccount(accountId);
      await snoozeStore.forgetAccount(accountId);
      await mailServers.forget(accountId);
      await calDavServers.forget(accountId);
      providers.forget(accountId);
      await publishChange(undefined);
    });
    manager.onChanged((connected: ReadonlyArray<ConnectedAccount>): void => {
      context.events.publish(accountsChangedContract, connected);
      scheduler.requestSoon();
    });
    new AccountsHandlers(manager, signInSettings).register(context.ipc);
    new MailServerHandlers(
      new MailServerAccounts(
        accounts,
        passwords,
        mailServers,
        new LiveMailServerCheck(),
        createAccountId,
        now,
        async (): Promise<void> => manager.notifyChanged(),
        context.logger,
      ),
    ).register(context.ipc);
    // Calendar-only accounts on other CalDAV servers sign in here with the rest; calendar syncs them.
    new CalDavHandlers(
      new CalDavAccounts(
        accounts,
        passwords,
        calDavServers,
        new CalDavAddressFinder(new DnsServiceRecordLookup()),
        new LiveCalDavServerCheck(
          new CalDavCalendarProvider(
            new CalendarFetchHttpClient(),
            directory,
            new IdSource(),
            (): string => Intl.DateTimeFormat().resolvedOptions().timeZone,
            new StoredCalDavServerSource(calDavServers),
            CalendarSourceKind.CalDav,
          ),
        ),
        createAccountId,
        now,
        async (): Promise<void> => manager.notifyChanged(),
        context.logger,
      ),
    ).register(context.ipc);
    new MailHandlers(
      service,
      context.logger,
      async (): Promise<number> => (await composeSettings.read()).undoSendSeconds,
    ).register(context.ipc);
    new MailLaterHandlers(service).register(context.ipc);
    new MailboxSettingsHandlers(
      new MailboxSettingsService(directory, new MailboxSettingsFactory(http, directory), context.logger, now),
    ).register(context.ipc);
    // Email links from other apps (Orbit as the Mac's mail app) start a message; nothing more.
    const mailLinks: IncomingMailLinks = new IncomingMailLinks(
      new ElectronMailLinkComposer(context.windows, context.events, context.logger),
      context.logger,
    );
    context.incomingLinks.handle(['mailto:'], (url: string): void => {
      void mailLinks.receive(url);
    });
    const defaultMailApp: () => DefaultBrowserState = (): DefaultBrowserState => ({
      isDefault: context.defaultApps.isDefaultFor('mailto'),
      canChange: context.appInfo.isPackaged,
    });
    context.ipc.handle(getDefaultMailAppContract, async (): Promise<DefaultBrowserState> =>
      Promise.resolve(defaultMailApp()),
    );
    context.ipc.handle(makeDefaultMailAppContract, async (): Promise<DefaultBrowserState> => {
      // Only the installed app declares the scheme; an unpackaged run would register Electron itself.
      if (context.appInfo.isPackaged) {
        context.defaultApps.makeDefaultFor('mailto');
      }
      return Promise.resolve(defaultMailApp());
    });
    new MailPrintHandlers(new ElectronMailPrinter(), service).register(context.ipc);
    new MailStorageHandlers(service).register(context.ipc);
    new MailAttachmentHandlers(
      service,
      new AttachmentTransfers(),
      new ElectronSaveLocationPicker((): string => app.getPath('downloads')),
      context.events,
      now,
    ).register(context.ipc);
    new MailNotificationHandlers(notificationSettings, async (): Promise<void> => {
      await showBadge(await cache.unreadInboxCount());
    }).register(context.ipc);
    new MailSignatureHandlers(directory, signatures, composeSettings).register(context.ipc);
    // The calendar, to-dos and notes start after mail, so their actions are looked up when the
    // user presses a button, never here.
    new MailCrossPartHandlers(
      new MailInvitations(service, context.actions),
      new MailCopies(service, context.actions),
    ).register(context.ipc);
    registerMailActions(context.actions, service);
    registerShowMessageAction(context.actions, new MessageLocator(cache, service), mailOpener);
    registerCalendarMailActions(context.actions, service);
    // File › New (⌘N) starts a message while mail shows; this item does from anywhere.
    context.menu.add({
      section: AppMenuSection.File,
      label: 'New Message',
      accelerator: 'Alt+CmdOrCtrl+N',
      command: MenuCommand.NewMessage,
    });
    scheduler.start(firstSyncDelayMilliseconds);
  }

  public override async stop(): Promise<void> {
    await this.scheduler?.stop();
  }
}
