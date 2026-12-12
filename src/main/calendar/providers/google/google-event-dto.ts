import type { GoogleAttendeeDto } from './google-attendee-dto';
import type { GoogleConferenceDataDto } from './google-conference-data-dto';
import type { GoogleEventTimeDto } from './google-event-time-dto';
import type { GooglePersonDto } from './google-person-dto';
import type { GoogleRemindersDto } from './google-reminders-dto';
import type { GoogleAttachmentDto } from './google-attachment-dto';

/**
 * The fields of a Google Calendar `Event` that Orbit reads, as Google sends them. A deleted event
 * in an incremental sync may carry little more than its `id` and `status: cancelled`.
 */
export interface GoogleEventDto {
  readonly id: string;
  readonly etag?: string | null | undefined;
  /** `confirmed`, `tentative` or `cancelled`. */
  readonly status?: string | null | undefined;
  readonly summary?: string | null | undefined;
  readonly description?: string | null | undefined;
  readonly location?: string | null | undefined;
  readonly start?: GoogleEventTimeDto | null | undefined;
  readonly end?: GoogleEventTimeDto | null | undefined;
  /** For one occurrence of a series: the series' id. */
  readonly recurringEventId?: string | null | undefined;
  readonly originalStartTime?: GoogleEventTimeDto | null | undefined;
  /** RRULE, EXDATE and RDATE lines, for a series itself. */
  readonly recurrence?: ReadonlyArray<string> | null | undefined;
  readonly iCalUID?: string | null | undefined;
  readonly sequence?: number | null | undefined;
  readonly organizer?: GooglePersonDto | null | undefined;
  readonly attendees?: ReadonlyArray<GoogleAttendeeDto> | null | undefined;
  readonly reminders?: GoogleRemindersDto | null | undefined;
  readonly hangoutLink?: string | null | undefined;
  readonly conferenceData?: GoogleConferenceDataDto | null | undefined;
  readonly transparency?: string | null | undefined;
  readonly visibility?: string | null | undefined;
  /** One of Google's eleven event colours; absent for the calendar's own. */
  readonly colorId?: string | null | undefined;
  /** Links to files in Google Drive. */
  readonly attachments?: ReadonlyArray<GoogleAttachmentDto> | null | undefined;
}
