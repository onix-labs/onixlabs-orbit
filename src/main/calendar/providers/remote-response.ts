import type { InvitationResponse } from '@shared/calendar/models/invitation-response';

import type { EventRecord } from '../storage/event-record';

/**
 * An answer to an invitation, for a provider to send.
 */
export interface RemoteResponse {
  readonly record: EventRecord;
  readonly series: ReadonlyArray<EventRecord>;
  readonly response: InvitationResponse;
  readonly comment?: string | undefined;
  /** A new time proposed with the answer, as ISO instants; only Outlook takes one. */
  readonly proposedStart?: string | undefined;
  readonly proposedEnd?: string | undefined;
  /** The user's addresses, to find them among the attendees. */
  readonly ownEmails: ReadonlyArray<string>;
}
