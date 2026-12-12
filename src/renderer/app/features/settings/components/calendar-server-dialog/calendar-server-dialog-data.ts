import type { AccountId } from '@shared/accounts/account-id';

/**
 * What the calendar-server dialog opens with: nothing to add an account, or the account to sign in again.
 */
export interface CalendarServerDialogData {
  readonly accountId?: AccountId | undefined;
  readonly email?: string | undefined;
}
