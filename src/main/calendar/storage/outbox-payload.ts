import type { EditScope } from '@shared/calendar/models/edit-scope';
import type { InvitationResponse } from '@shared/calendar/models/invitation-response';

import type { EventField } from './event-field';
import type { QueuedFile } from './queued-file';
import type { QueuedRemoval } from './queued-removal';
import type { RepeatChange } from './repeat-change';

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
  /** Present only when the user changed how the event repeats. */
  readonly repeat?: RepeatChange | undefined;
  /** For an update: the parts of the event that changed, the only ones sent. */
  readonly fields?: ReadonlyArray<EventField> | undefined;
  readonly response?: InvitationResponse | undefined;
  readonly comment?: string | undefined;
  /** A new time proposed with the answer (Outlook only), as ISO instants. */
  readonly proposedStart?: string | undefined;
  readonly proposedEnd?: string | undefined;
  /** Asks the server for a Teams or Meet link with the change. */
  readonly addVideoCall?: boolean | undefined;
  /** Whether the attendees are told of the change; `undefined` tells them. */
  readonly notifyAttendees?: boolean | undefined;
  /** For adding a file: the file. */
  readonly file?: QueuedFile | undefined;
  /** For removing a file: which. */
  readonly removal?: QueuedRemoval | undefined;
}
