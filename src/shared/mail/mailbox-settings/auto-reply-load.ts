import type { AutoReply } from './auto-reply';
import type { MailboxSettingsStatus } from './mailbox-settings-status';

/**
 * An account's out-of-office reply, or why it could not be read, with what its service offers.
 */
export interface AutoReplyLoad {
  readonly status: MailboxSettingsStatus;
  readonly autoReply?: AutoReply | undefined;
  /** Gmail's replies have a subject. */
  readonly hasSubject: boolean;
  /** Outlook's replies can differ for people outside the organisation. */
  readonly hasExternalMessage: boolean;
  /** Changing the reply needs a permission the account hasn't granted, though reading it works. */
  readonly needsPermissionToChange: boolean;
}
