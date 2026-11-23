import type { AccountId } from '../accounts/account-id';

/**
 * A message set to send later.
 */
export interface ScheduledMail {
  /** Orbit's id for it: `local:` and the outbox id, or `remote:` and the service's schedule id. */
  readonly id: string;
  readonly accountId: AccountId;
  readonly subject: string;
  readonly to: string;
  readonly sendAt: string;
  /** Orbit holds it, so it goes only while Orbit is running; otherwise the service holds it. */
  readonly isHeldByOrbit: boolean;
}
