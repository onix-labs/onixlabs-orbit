import type { GraphAttendeeDto } from './graph-attendee-dto';
import type { GraphDateTimeDto } from './graph-date-time-dto';
import type { GraphLocationDto } from './graph-location-dto';
import type { GraphOnlineMeetingDto } from './graph-online-meeting-dto';
import type { GraphRecipientDto } from './graph-recipient-dto';
import type { GraphResponseStatusDto } from './graph-response-status-dto';
import type { GraphTextBodyDto } from './graph-text-body-dto';

/**
 * The fields of Graph's `event` that Orbit reads, as Graph sends them.
 */
export interface GraphEventDto {
  readonly id: string;
  readonly '@odata.etag'?: string | null | undefined;
  readonly iCalUId?: string | null | undefined;
  readonly subject?: string | null | undefined;
  readonly bodyPreview?: string | null | undefined;
  readonly body?: GraphTextBodyDto | null | undefined;
  readonly start: GraphDateTimeDto;
  readonly end: GraphDateTimeDto;
  readonly isAllDay?: boolean | null | undefined;
  readonly isCancelled?: boolean | null | undefined;
  readonly isOrganizer?: boolean | null | undefined;
  readonly location?: GraphLocationDto | null | undefined;
  readonly attendees?: ReadonlyArray<GraphAttendeeDto> | null | undefined;
  readonly organizer?: GraphRecipientDto | null | undefined;
  readonly responseStatus?: GraphResponseStatusDto | null | undefined;
  readonly onlineMeeting?: GraphOnlineMeetingDto | null | undefined;
  readonly onlineMeetingUrl?: string | null | undefined;
  readonly isReminderOn?: boolean | null | undefined;
  readonly reminderMinutesBeforeStart?: number | null | undefined;
  readonly type?: string | null | undefined;
  readonly seriesMasterId?: string | null | undefined;
  readonly originalStartTimeZone?: string | null | undefined;
  /** The zone the event ends in, as Outlook names it (a Windows name or IANA). */
  readonly originalEndTimeZone?: string | null | undefined;
  readonly originalStart?: string | null | undefined;
  readonly showAs?: string | null | undefined;
  readonly sensitivity?: string | null | undefined;
  /** The names of the Outlook categories the event is in. */
  readonly categories?: ReadonlyArray<string> | null | undefined;
  /** Files are attached, listed only when asked for. */
  readonly hasAttachments?: boolean | null | undefined;
}
