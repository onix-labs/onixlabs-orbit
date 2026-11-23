import type { AccountId } from '@shared/accounts/account-id';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';

/**
 * A message handed to its service to send later, kept here to list, edit or cancel.
 */
export interface ScheduledRecord {
  readonly scheduleId: string;
  readonly accountId: AccountId;
  readonly sendAt: number;
  readonly mail: OutgoingMail;
}
