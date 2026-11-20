import { isoDateToUtc } from '@shared/todos/iso-date-to-utc';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import { weekdayOf } from '@shared/todos/weekday-of';

/**
 * Writes an Orbit to-do as the body of a Graph task request. Only the fields To Do keeps are sent;
 * Orbit's flag becomes To Do's "Important".
 * @param todo The to-do.
 * @returns Returns the request body.
 */
export function todoToGraphTask(todo: Todo): Readonly<Record<string, unknown>> {
  return {
    title: todo.title,
    body: { content: todo.notes, contentType: 'text' },
    importance: todo.isFlagged ? 'high' : 'normal',
    status: todo.completedAt === undefined ? 'notStarted' : 'completed',
    dueDateTime: todo.due === undefined ? null : { dateTime: `${todo.due.date}T00:00:00.0000000`, timeZone: 'UTC' },
    isReminderOn: todo.reminderAt !== undefined,
    reminderDateTime: todo.reminderAt === undefined ? null : { dateTime: utc(todo.reminderAt), timeZone: 'UTC' },
    recurrence: recurrenceOf(todo),
    categories: todo.tags,
  };
}

function utc(instant: string): string {
  return new Date(instant).toISOString().replace('Z', '');
}

// Graph needs a due day to repeat from, and the day of the month for monthly and yearly repeats.
function recurrenceOf(todo: Todo): Readonly<Record<string, unknown>> | null {
  if (todo.repeat === undefined || todo.due === undefined) {
    return null;
  }
  const day: Date = isoDateToUtc(todo.due.date);
  const range: Readonly<Record<string, unknown>> = { type: 'noEnd', startDate: todo.due.date };
  switch (todo.repeat.frequency) {
    case RepeatFrequency.Daily:
      return { pattern: { type: 'daily', interval: todo.repeat.interval }, range };
    case RepeatFrequency.Weekly:
      return {
        pattern: {
          type: 'weekly',
          interval: todo.repeat.interval,
          daysOfWeek: todo.repeat.weekdays.length === 0 ? [weekdayOf(todo.due.date)] : todo.repeat.weekdays,
          firstDayOfWeek: 'monday',
        },
        range,
      };
    case RepeatFrequency.Monthly:
      return {
        pattern: { type: 'absoluteMonthly', interval: todo.repeat.interval, dayOfMonth: day.getUTCDate() },
        range,
      };
    case RepeatFrequency.Yearly:
      return {
        pattern: {
          type: 'absoluteYearly',
          interval: todo.repeat.interval,
          dayOfMonth: day.getUTCDate(),
          month: day.getUTCMonth() + 1,
        },
        range,
      };
  }
}
