import type { AccountId } from '../accounts/account-id';

/**
 * How Orbit tells the user about new mail.
 */
export interface MailNotificationSettings {
  /** Desktop notifications for new mail at all. */
  readonly isEnabled: boolean;
  /** Only mail arriving in an inbox; otherwise the user's own folders too (never Junk or Deleted). */
  readonly isInboxOnly: boolean;
  /** The sender and subject with a line of the message; otherwise only who it is from. */
  readonly isPreviewShown: boolean;
  readonly isSilent: boolean;
  /** The unread count on Orbit's Dock icon. */
  readonly isDockCountShown: boolean;
  /** Accounts the user doesn't want notifications for. */
  readonly mutedAccountIds: ReadonlyArray<AccountId>;
}
