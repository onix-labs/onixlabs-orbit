import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';

/**
 * What a subscription's address sent.
 */
export interface SubscriptionFetchResult {
  /** True when the server said nothing changed since the ETag Orbit sent. */
  readonly isUnchanged: boolean;
  readonly calendar?: IcsReadResult | undefined;
  readonly etag?: string | undefined;
  /** The feed's own name (X-WR-CALNAME), for naming a new subscription. */
  readonly name?: string | undefined;
}
