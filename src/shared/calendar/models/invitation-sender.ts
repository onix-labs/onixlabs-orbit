import type { AccountId } from '../../accounts/account-id';

/**
 * A mail account that can send the invitations of a meeting on one of Orbit's own calendars.
 */
export interface InvitationSender {
  readonly accountId: AccountId;
  readonly email: string;
  readonly name: string;
}
