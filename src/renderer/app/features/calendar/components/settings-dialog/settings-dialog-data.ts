import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';

/**
 * What the calendar settings dialog shows.
 */
export interface SettingsDialogData {
  readonly settings: CalendarSettings;
  readonly calendars: ReadonlyArray<CalendarSummary>;
  readonly status?: CalendarSyncStatus | undefined;
}
