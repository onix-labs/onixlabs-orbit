import type { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarId } from '@shared/calendar/models/calendar-id';

import type { AddCalendarMode } from './add-calendar-mode';

/**
 * What the user asked to add.
 */
export interface AddCalendarResult {
  readonly mode: AddCalendarMode;
  readonly name: string;
  readonly color: CalendarColor;
  readonly url: string;
  readonly calendarId?: CalendarId | undefined;
  readonly text: string;
}
