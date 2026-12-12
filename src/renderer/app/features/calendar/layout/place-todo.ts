import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { isTimeZone } from '@shared/calendar/time/is-time-zone';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';

import type { PlacedTodo } from './placed-todo';
import { wallMinute } from './wall-minute';

/**
 * Places a due to-do in the calendar's zone. A to-do due on a day stays on that day; one due at a
 * time in another zone (or the computer's, when it names none) moves to where that instant falls.
 * @param todo The to-do.
 * @param timeZone The zone the calendar is shown in.
 * @returns Returns where it sits, or `undefined` when its due day can't be read.
 */
export function placeTodo(todo: CalendarTodo, timeZone: string): PlacedTodo | undefined {
  const date: CivilDate | undefined = parseCivilDate(todo.due.date);
  if (date === undefined) {
    return undefined;
  }
  const time: RegExpExecArray | null = /^(\d{2}):(\d{2})$/.exec(todo.due.time ?? '');
  if (time === null) {
    return { todo, date };
  }
  const zone: string =
    todo.due.timeZone !== undefined && isTimeZone(todo.due.timeZone) ? todo.due.timeZone : systemTimeZone();
  const instant: number = instantFromZoned(
    { ...date, hour: Number(time[1]), minute: Number(time[2]), second: 0 },
    zone,
  );
  return { todo, date: civilDateOf(instant, timeZone), minute: wallMinute(instant, timeZone), instant };
}
