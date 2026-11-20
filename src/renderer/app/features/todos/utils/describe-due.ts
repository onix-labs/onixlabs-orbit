import { addDays } from '@shared/todos/add-days';
import { isoDateToUtc } from '@shared/todos/iso-date-to-utc';
import type { TodoDue } from '@shared/todos/todo-due';

const weekdays: ReadonlyArray<string> = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const months: ReadonlyArray<string> = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * Says when a to-do is due, briefly and the British way: "Today 17:00", "Tomorrow", "Fri",
 * "Mon 24 Nov", "3 Jan 2027".
 * @param due When it is due.
 * @param today Today, as `YYYY-MM-DD`.
 * @returns Returns the words.
 */
export function describeDue(due: TodoDue, today: string): string {
  const day: string = describeDay(due.date, today);
  return due.time === undefined ? day : `${day} ${due.time}`;
}

function describeDay(date: string, today: string): string {
  if (date === today) {
    return 'Today';
  }
  if (date === addDays(today, 1)) {
    return 'Tomorrow';
  }
  if (date === addDays(today, -1)) {
    return 'Yesterday';
  }
  const day: Date = isoDateToUtc(date);
  const weekday: string = weekdays[day.getUTCDay()] ?? '';
  if (date > today && date <= addDays(today, 6)) {
    return weekday;
  }
  const month: string = months[day.getUTCMonth()] ?? '';
  return date.slice(0, 4) === today.slice(0, 4)
    ? `${weekday} ${String(day.getUTCDate())} ${month}`
    : `${String(day.getUTCDate())} ${month} ${date.slice(0, 4)}`;
}
