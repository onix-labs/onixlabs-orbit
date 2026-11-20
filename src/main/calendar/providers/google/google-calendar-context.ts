import type { GoogleReminderDto } from './google-reminder-dto';

/**
 * What an `events.list` answer says about its calendar, which each of its events needs: the
 * calendar's zone and its default reminders.
 */
export interface GoogleCalendarContext {
  readonly timeZone: string;
  readonly defaultReminders: ReadonlyArray<GoogleReminderDto>;
}
