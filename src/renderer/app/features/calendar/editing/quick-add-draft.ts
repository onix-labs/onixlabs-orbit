import type { EventDraft } from '@shared/calendar/models/event-draft';
import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { addDays } from '@shared/calendar/time/add-days';
import type { Weekday } from '@shared/calendar/time/weekday';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { parseQuickAdd } from '@shared/todos/parse-quick-add';
import type { QuickAddResult } from '@shared/todos/quick-add-result';

import { wallMinute } from '../layout/wall-minute';
import type { QuickAddOptions } from './quick-add-options';
import { recurrenceOfRepeat } from './recurrence-of-repeat';

const hour: number = 3_600_000;

/**
 * The first day from `date` on which a weekly repeat falls: "Gym every monday 7am" typed on a
 * Saturday morning starts on Monday, not on Sunday (when 7am next comes round).
 */
function firstRepeatDay(date: CivilDate, recurrence: RecurrenceRule | undefined): CivilDate {
  const days: ReadonlyArray<Weekday> = (recurrence?.byDay ?? []).map((day: RecurrenceDay): Weekday => day.weekday);
  if (days.length === 0) {
    return date;
  }
  for (let offset: number = 0; offset < 7; offset++) {
    const candidate: CivilDate = addDays(date, offset);
    if (days.includes(weekdayOf(candidate))) {
      return candidate;
    }
  }
  return date;
}

/**
 * Reads a line such as "Lunch with Sam Friday 1pm" or "Gym every monday 7am" as an event, the way
 * the to-dos' quick add reads it: the words it understands give the day, the time and the repeat,
 * and the rest is the title. A time makes an hour's event; a day alone an all-day event; neither,
 * an hour from the next hour today.
 * @param text What the user typed.
 * @param options What the line can't say for itself.
 * @returns Returns the event to make, or `undefined` when there is no title.
 */
export function quickAddDraft(text: string, options: QuickAddOptions): EventDraft | undefined {
  const parsed: QuickAddResult = parseQuickAdd(text, options.now);
  const title: string = parsed.title.trim();
  if (title === '') {
    return undefined;
  }
  const zone: string = options.timeZone;
  const today: CivilDate = civilDateOf(options.now.getTime(), zone);
  const recurrence: RecurrenceRule | undefined =
    parsed.repeat === undefined ? undefined : recurrenceOfRepeat(parsed.repeat, options.weekStart);
  const due: CivilDate | undefined = parsed.due === undefined ? undefined : parseCivilDate(parsed.due.date);
  const date: CivilDate | undefined = due === undefined ? undefined : firstRepeatDay(due, recurrence);
  const time: string | undefined = parsed.due?.time;
  let start: string;
  let end: string;
  let isAllDay: boolean = false;
  if (date !== undefined && time === undefined) {
    start = formatCivilDate(date);
    end = formatCivilDate(addDays(date, 1));
    isAllDay = true;
  } else {
    const [hours, minutes]: ReadonlyArray<number> =
      time === undefined
        ? [Math.min(23, Math.floor(wallMinute(options.now.getTime(), zone) / 60) + 1), 0]
        : time.split(':').map(Number);
    const from: number = instantFromZoned(
      { ...(date ?? today), hour: hours ?? 0, minute: minutes ?? 0, second: 0 },
      zone,
    );
    start = new Date(from).toISOString();
    end = new Date(from + hour).toISOString();
  }
  return {
    calendarId: options.calendarId,
    title,
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay,
    start,
    end,
    timeZone: zone,
    recurrence,
    attendees: [],
    reminderMinutes: options.reminderMinutes,
  };
}
