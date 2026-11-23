import type { ConnectionState } from '../outbox/connection-state';
import { NetworkError } from '../../net/network-error';
import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import type { ConnectedAccount } from '@shared/accounts/connected-account';
import type { MailAddress } from '@shared/mail/mail-address';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';

import { AccountSignInRequiredError } from '../../accounts/account-sign-in-required-error';
import type { AccountStore } from '../../accounts/account-store';
import type { AppLogger } from '../../logging/app-logger';
import type { MailCacheStore } from '../cache/mail-cache-store';
import type { MailContactStore } from '../contacts/mail-contact-store';
import { MailThrottledError } from '../errors/mail-throttled-error';
import type { NewMailAnnouncer } from '../new-mail-announcer';
import type { FolderSyncPage } from '../providers/folder-sync-page';
import type { MailProvider } from '../providers/mail-provider';
import type { MailProviderRegistry } from '../providers/mail-provider-registry';

/** At most this many pages per folder per sync; the next sync carries on from the cursor. */
const maximumPages: number = 10;

/**
 * Brings the cache up to date with each account: its folders, then each system folder and every
 * folder the user has opened. New unread mail in an inbox that was synced before is announced.
 * One account failing (offline, throttled, signed out) never stops the others.
 */
export class MailSynchronizer {
  private readonly pausedUntil: Map<AccountId, number> = new Map<AccountId, number>();

  public constructor(
    private readonly accounts: AccountStore,
    private readonly cache: MailCacheStore,
    private readonly providers: MailProviderRegistry,
    private readonly announcer: NewMailAnnouncer,
    private readonly onChanged: (accountId: AccountId) => Promise<void>,
    private readonly logger: AppLogger,
    private readonly now: () => number,
    private readonly contacts: MailContactStore,
    /** Hears of unread mail first seen in an inbox or the user's own folder, for notifications. */
    private readonly onArrived: (
      account: Account,
      folder: MailFolder,
      messages: ReadonlyArray<MailMessageSummary>,
    ) => Promise<void> = async (): Promise<void> => Promise.resolve(),
    /** Whether the services can be reached, as each sync finds. */
    private readonly connection?: ConnectionState,
    /** Fetches the text of an inbox's recent messages ahead, to read offline. */
    private readonly fetchAhead?: (account: Account, inbox: MailFolder) => Promise<void>,
  ) {}

  public async syncAll(): Promise<void> {
    const accounts: ReadonlyArray<ConnectedAccount> = await this.accounts.list();
    for (const account of accounts) {
      const paused: number = this.pausedUntil.get(account.id) ?? 0;
      if (account.capabilities.includes(AccountCapability.Mail) && !account.needsSignIn && paused <= this.now()) {
        await this.syncAccount(account);
      }
    }
  }

  public async syncAccount(account: Account): Promise<void> {
    try {
      const provider: MailProvider = this.providers.for(account);
      const folders: ReadonlyArray<MailFolder> = await provider.listFolders();
      await this.cache.saveFolders(account.id, folders);
      for (const folder of folders) {
        const ref: MailFolderRef = { accountId: account.id, folderId: folder.id };
        if (folder.role !== MailFolderRole.Other || (await this.cache.wasSynced(ref))) {
          await this.syncFolder(account, folder);
        }
      }
      this.pausedUntil.delete(account.id);
      this.connection?.markOnline();
      const inbox: MailFolder | undefined = folders.find(
        (folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox,
      );
      if (inbox !== undefined) {
        await this.fetchAhead?.(account, inbox);
      }
    } catch (error: unknown) {
      this.noteFailure(account, error);
    } finally {
      await this.onChanged(account.id);
    }
  }

  /**
   * Syncs one folder now.
   * @param account The account.
   * @param folder The folder.
   * @returns Returns `true` when anything changed.
   */
  public async syncFolder(account: Account, folder: MailFolder): Promise<boolean> {
    const provider: MailProvider = this.providers.for(account);
    const ref: MailFolderRef = { accountId: account.id, folderId: folder.id };
    const caughtUp: number | undefined = await this.cache.caughtUpAt(ref);
    let cursor: string | undefined = await this.cache.cursor(ref);
    let changed: boolean = false;
    const arrivals: Array<MailMessageSummary> = [];
    for (let page: number = 0; page < maximumPages; page++) {
      const result: FolderSyncPage = await provider.syncFolder(folder, cursor);
      const inserted: ReadonlyArray<MailMessageSummary> = await this.cache.applySync(ref, result, this.now());
      changed = changed || result.changed.length > 0 || result.removed.length > 0;
      arrivals.push(...inserted);
      await this.contacts.noteHeard(
        inserted.flatMap((message: MailMessageSummary): ReadonlyArray<MailAddress> => [message.from, ...message.to]),
      );
      cursor = result.cursor;
      if (!result.hasMore) {
        break;
      }
    }
    const isWatched: boolean = folder.role === MailFolderRole.Inbox || folder.role === MailFolderRole.Other;
    if (caughtUp !== undefined && isWatched) {
      // A first sync can take several rounds to page through older mail, so only once the folder has
      // caught up is a message Orbit sees for the first time new, whatever date it carries.
      const unread: Array<MailMessageSummary> = arrivals.filter(
        (message: MailMessageSummary): boolean => !message.isRead,
      );
      if (unread.length > 0) {
        if (folder.role === MailFolderRole.Inbox) {
          await this.announcer.announce(account, unread);
        }
        await this.tellArrived(account, folder, unread);
      }
    }
    return changed;
  }

  // A notification that can't be shown never stops the sync.
  private async tellArrived(
    account: Account,
    folder: MailFolder,
    messages: ReadonlyArray<MailMessageSummary>,
  ): Promise<void> {
    try {
      await this.onArrived(account, folder, messages);
    } catch (error: unknown) {
      this.logger.warn('mail', 'Could not tell the user of new mail.', error);
    }
  }

  private noteFailure(account: Account, error: unknown): void {
    if (error instanceof NetworkError) {
      this.connection?.markOffline();
    }
    if (error instanceof AccountSignInRequiredError) {
      this.logger.info('mail', `Not syncing ${account.id} until it signs in again.`);
      return;
    }
    if (error instanceof MailThrottledError) {
      this.pausedUntil.set(account.id, this.now() + error.retryAfterSeconds * 1000);
      this.logger.warn('mail', `${account.id} is throttled for ${String(error.retryAfterSeconds)} seconds.`);
      return;
    }
    this.logger.warn('mail', `Syncing ${account.id} failed.`, error);
  }
}
