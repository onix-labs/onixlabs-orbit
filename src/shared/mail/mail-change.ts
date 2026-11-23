import type { AccountId } from '../accounts/account-id';

/**
 * Tells windows that mail changed (a sync brought news, a message was moved), so they reload what
 * they show.
 */
export interface MailChange {
  /** The account that changed; left out when it may be any of them. */
  readonly accountId?: AccountId | undefined;
  /** Unread messages across every account's inbox, for the side strip's badge. */
  readonly unreadCount: number;
  /** The mail services can't be reached. */
  readonly isOffline?: boolean | undefined;
  /** Changes made offline, waiting to go. */
  readonly waiting?: number | undefined;
}
