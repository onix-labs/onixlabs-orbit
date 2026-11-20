import type { GoogleReminderDto } from './google-reminder-dto';

/**
 * A Google event's reminders: the calendar's defaults, or its own.
 */
export interface GoogleRemindersDto {
  readonly useDefault?: boolean | null | undefined;
  readonly overrides?: ReadonlyArray<GoogleReminderDto> | null | undefined;
}
