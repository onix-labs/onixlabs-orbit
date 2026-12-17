import type { MailboxSettingsOutcome } from './mailbox-settings-outcome';

/**
 * The answer to a change to an account's out-of-office reply or rules.
 */
export interface MailboxSettingsResult {
  readonly outcome: MailboxSettingsOutcome;
  /** Why it was refused, in words for the user. */
  readonly message?: string | undefined;
}
