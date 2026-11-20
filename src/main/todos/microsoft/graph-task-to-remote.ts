import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import type { TodoDue } from '@shared/todos/todo-due';
import { Weekday } from '@shared/todos/weekday';
import { z, type ZodSafeParseResult } from 'zod';

import type { RemoteTodo } from '../sync/remote-todo';
import type { GraphDateTime } from './graph-date-time';
import type { GraphRecurrence } from './graph-recurrence';
import type { GraphTask } from './graph-task';

/**
 * Reads a Microsoft To Do task in Orbit's terms. To Do's "Important" star is Orbit's flag; its due
 * days carry no time, so a time set in Orbit stays Orbit's.
 * @param task The task, as Graph sent it (in UTC, which the transport asks for).
 * @returns Returns the task as a {@link RemoteTodo}.
 */
export function graphTaskToRemote(task: GraphTask): RemoteTodo {
  const isCompleted: boolean = task.status === 'completed';
  const updatedAt: string = toIso(task.lastModifiedDateTime) ?? new Date(0).toISOString();
  return {
    remoteId: task.id,
    updatedAt,
    title: task.title ?? '',
    notes: task.body === undefined || task.body === null ? '' : toText(task.body.content, task.body.contentType),
    due: toDue(task.dueDateTime),
    reminderAt: task.isReminderOn === true ? toInstant(task.reminderDateTime) : undefined,
    repeat: toRepeat(task.recurrence),
    isFlagged: task.importance === 'high',
    completedAt: isCompleted ? (toInstant(task.completedDateTime) ?? updatedAt) : undefined,
    tags: (task.categories ?? []).map((name: string): string => name.trim().replace(/[\s#,]+/g, '-')).filter(Boolean),
  };
}

function toIso(value: string | undefined): string | undefined {
  const time: number = Date.parse(value ?? '');
  return Number.isNaN(time) ? undefined : new Date(time).toISOString();
}

function toInstant(value: GraphDateTime | null | undefined): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  // Graph's dateTime has no offset; in UTC (as asked for) it is read as such.
  const zone: string = value.timeZone.toUpperCase() === 'UTC' ? 'Z' : '';
  return toIso(`${value.dateTime.replace(/(\.\d{3})\d*$/, '$1')}${zone}`);
}

function toDue(value: GraphDateTime | null | undefined): TodoDue | undefined {
  const date: string | undefined = value?.dateTime.slice(0, 10);
  return date !== undefined && /^\d{4}-\d{2}-\d{2}$/.test(date) ? { date } : undefined;
}

function toRepeat(recurrence: GraphRecurrence | null | undefined): RepeatRule | undefined {
  if (recurrence === undefined || recurrence === null) {
    return undefined;
  }
  const type: string = recurrence.pattern.type.toLowerCase();
  const frequency: RepeatFrequency | undefined =
    type === 'daily'
      ? RepeatFrequency.Daily
      : type === 'weekly'
        ? RepeatFrequency.Weekly
        : type.endsWith('monthly')
          ? RepeatFrequency.Monthly
          : type.endsWith('yearly')
            ? RepeatFrequency.Yearly
            : undefined;
  if (frequency === undefined) {
    return undefined;
  }
  const weekdays: Array<Weekday> = [];
  for (const day of recurrence.pattern.daysOfWeek ?? []) {
    const parsed: ZodSafeParseResult<Weekday> = z.enum(Weekday).safeParse(day.toLowerCase());
    if (parsed.success && frequency === RepeatFrequency.Weekly) {
      weekdays.push(parsed.data);
    }
  }
  return { frequency, interval: Math.min(999, Math.max(1, Math.floor(recurrence.pattern.interval))), weekdays };
}

function toText(content: string, contentType: string): string {
  if (contentType.toLowerCase() !== 'html') {
    return content;
  }
  return content
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}
