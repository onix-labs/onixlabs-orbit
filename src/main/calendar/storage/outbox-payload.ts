import type { EditScope } from '@shared/calendar/models/edit-scope';
import type { InvitationResponse } from '@shared/calendar/models/invitation-response';

/**
 * What an outbox entry needs beyond the event's current row (which a delete no longer has).
 */
export interface OutboxPayload {
  readonly remoteId?: string | undefined;
  readonly etag?: string | undefined;
  readonly seriesRemoteId?: string | undefined;
  /** The UID, for a CalDAV delete or a rewrite of the whole series. */
  readonly uid?: string | undefined;
  readonly scope?: EditScope | undefined;
  /** The occurrence's start before the change, for a change to a whole Graph series. */
  readonly originalStart?: string | undefined;
  readonly response?: InvitationResponse | undefined;
  readonly comment?: string | undefined;
}
