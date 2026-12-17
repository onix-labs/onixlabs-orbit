import { isoDateToUtc } from '@shared/todos/iso-date-to-utc';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { weekdayOf } from '@shared/todos/weekday-of';

import { TodoField } from '../todo-field';

const everyField: ReadonlySet<TodoField> = new Set<TodoField>(Object.values(TodoField));

/**
 * Writes an Orbit to-do as the body of a Graph task request. Only the fields To Do keeps are sent,
 * and of those only the ones asked for, so a change to one never writes over another (To Do's own
 * formatting of the notes, say). Orbit's high priority becomes To Do's "Important" and any other
 * priority "normal" (To Do shows only the star, so its "low" is never used); steps go on their own,
 * as checklist items.
 * @param todo The to-do.
 * @param fields The fields to send; every one for a new task.
 * @returns Returns the request body.
 */
export function todoToGraphTask(
  todo: Todo,
  fields: ReadonlySet<TodoField> = everyField,
): Readonly<Record<string, unknown>> {
  const body: Record<string, unknown> = {};
  if (fields.has(TodoField.Title)) {
    body['title'] = todo.title;
  }
  if (fields.has(TodoField.Notes)) {
    body['body'] = { content: todo.notes, contentType: 'text' };
  }
  if (fields.has(TodoField.HighPriority)) {
    body['importance'] = todo.priority === TodoPriority.High ? 'high' : 'normal';
  }
  if (fields.has(TodoField.Completed)) {
    body['status'] = todo.completedAt === undefined ? 'notStarted' : 'completed';
  }
  // A repeat hangs off the due day, so either one changing sends both.
  if (fields.has(TodoField.Due) || fields.has(TodoField.Repeat)) {
    body['dueDateTime'] =
      todo.due === undefined ? null : { dateTime: `${todo.due.date}T00:00:00.0000000`, timeZone: 'UTC' };
    body['recurrence'] = recurrenceOf(todo);
  }
  if (fields.has(TodoField.Reminder)) {
    body['isReminderOn'] = todo.reminderAt !== undefined;
    body['reminderDateTime'] =
      todo.reminderAt === undefined ? null : { dateTime: utc(todo.reminderAt), timeZone: 'UTC' };
  }
  if (fields.has(TodoField.Tags)) {
    body['categories'] = todo.tags;
  }
  return body;
}

function utc(instant: string): string {
  return new Date(instant).toISOString().replace('Z', '');
}

const indexes: ReadonlyMap<number, string> = new Map<number, string>([
  [1, 'first'],
  [2, 'second'],
  [3, 'third'],
  [4, 'fourth'],
  [-1, 'last'],
]);

// Graph needs a due day to repeat from, and the day of the month for monthly and yearly repeats;
// "the first Monday" is its relative pattern, and a last day its end-date range.
function recurrenceOf(todo: Todo): Readonly<Record<string, unknown>> | null {
  if (todo.repeat === undefined || todo.due === undefined) {
    return null;
  }
  const day: Date = isoDateToUtc(todo.due.date);
  const range: Readonly<Record<string, unknown>> =
    todo.repeat.until === undefined
      ? { type: 'noEnd', startDate: todo.due.date }
      : { type: 'endDate', startDate: todo.due.date, endDate: todo.repeat.until };
  const index: string | undefined =
    todo.repeat.weekOfMonth === undefined ? undefined : indexes.get(todo.repeat.weekOfMonth);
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
      if (index !== undefined) {
        return {
          pattern: {
            type: 'relativeMonthly',
            interval: todo.repeat.interval,
            daysOfWeek: [weekdayOf(todo.due.date)],
            index,
          },
          range,
        };
      }
      return {
        pattern: { type: 'absoluteMonthly', interval: todo.repeat.interval, dayOfMonth: day.getUTCDate() },
        range,
      };
    case RepeatFrequency.Yearly:
      if (index !== undefined) {
        return {
          pattern: {
            type: 'relativeYearly',
            interval: todo.repeat.interval,
            daysOfWeek: [weekdayOf(todo.due.date)],
            index,
            month: day.getUTCMonth() + 1,
          },
          range,
        };
      }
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
