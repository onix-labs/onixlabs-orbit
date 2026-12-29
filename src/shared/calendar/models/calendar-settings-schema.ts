import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTimeZone } from '../time/is-time-zone';
import { Weekday } from '../time/weekday';
import { calendarIdSchema } from './calendar-id-schema';
import type { CalendarSettings } from './calendar-settings';
import { CalendarViewKind } from './calendar-view-kind';
import { TimeGridDensity } from './time-grid-density';

/**
 * Checks {@link CalendarSettings}.
 */
export const calendarSettingsSchema: ZodType<CalendarSettings> = z
  .strictObject({
    weekStart: z.enum(Weekday),
    workingDays: z.array(z.enum(Weekday)).max(7),
    workingHoursStart: z.int().min(0).max(1440),
    workingHoursEnd: z.int().min(0).max(1440),
    defaultCalendarId: calendarIdSchema.optional(),
    timeZone: z
      .string()
      .max(64)
      .refine((zone: string): boolean => zone === '' || isTimeZone(zone), { message: 'Not a time zone.' }),
    defaultReminderMinutes: z.int().min(0).max(40_320).optional(),
    defaultView: z.enum(CalendarViewKind),
    showTodos: z.boolean().optional(),
    showWeekNumbers: z.boolean(),
    secondTimeZone: z
      .string()
      .max(64)
      .refine((zone: string): boolean => zone === '' || isTimeZone(zone), { message: 'Not a time zone.' }),
    density: z.enum(TimeGridDensity),
    startHour: z.int().min(0).max(23).optional(),
  })
  .refine((settings: CalendarSettings): boolean => settings.workingHoursEnd > settings.workingHoursStart, {
    message: 'Working hours must end after they start.',
  });
