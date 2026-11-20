import type { GoogleReminderDto } from './google-reminder-dto';

/**
 * One page of Google's `events.list`. The events are checked one by one, so one Orbit can't read
 * doesn't lose the page.
 */
export interface GoogleEventsPageDto {
  readonly items?: ReadonlyArray<unknown> | null | undefined;
  readonly nextPageToken?: string | null | undefined;
  /** On the last page only: where the next incremental sync starts. */
  readonly nextSyncToken?: string | null | undefined;
  /** The calendar's own time zone. */
  readonly timeZone?: string | null | undefined;
  readonly defaultReminders?: ReadonlyArray<GoogleReminderDto> | null | undefined;
}
