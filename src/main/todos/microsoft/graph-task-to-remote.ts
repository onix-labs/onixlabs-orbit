import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { RepeatRule } from '@shared/todos/repeat-rule';
import type { TodoDue } from '@shared/todos/todo-due';
import { Weekday } from '@shared/todos/weekday';
import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { RemoteTodo } from '../sync/remote-todo';
import type { RemoteTodoStep } from '../sync/remote-todo-step';
import type { GraphChecklistItem } from './graph-checklist-item';
import type { GraphDateTime } from './graph-date-time';
import type { GraphRecurrence } from './graph-recurrence';
import type { GraphTask } from './graph-task';

const places: ReadonlyMap<string, number> = new Map<string, number>([
  ['first', 1],
  ['second', 2],
  ['third', 3],
  ['fourth', 4],
  ['last', -1],
]);

/**
 * Reads a Microsoft To Do task in Orbit's terms. To Do's "Important" star is Orbit's high priority
 * ("normal" and "low" are both not high); its due days carry no time, so a time set in Orbit stays Orbit's.
 * @param task The task, as Graph sent it (in UTC, which the transport asks for).
 * @param localZone The user's time zone, which To Do set the due day's midnight in.
 * @param steps Its checklist items, which Graph serves apart from the task.
 * @returns Returns the task as a {@link RemoteTodo}.
 */
export function graphTaskToRemote(
  task: GraphTask,
  localZone: string = Intl.DateTimeFormat().resolvedOptions().timeZone,
  steps: ReadonlyArray<GraphChecklistItem> = [],
): RemoteTodo {
  const isCompleted: boolean = task.status === 'completed';
  const updatedAt: string = toIso(task.lastModifiedDateTime) ?? new Date(0).toISOString();
  return {
    remoteId: task.id,
    updatedAt,
    title: task.title ?? '',
    notes: task.body === undefined || task.body === null ? '' : toText(task.body.content, task.body.contentType),
    due: toDue(task.dueDateTime, localZone),
    reminderAt: task.isReminderOn === true ? toInstant(task.reminderDateTime) : undefined,
    repeat: toRepeat(task.recurrence),
    isHighPriority: task.importance?.toLowerCase() === 'high',
    completedAt: isCompleted ? (toInstant(task.completedDateTime) ?? updatedAt) : undefined,
    tags: (task.categories ?? []).map((name: string): string => name.trim().replace(/[\s#,]+/g, '-')).filter(Boolean),
    steps: steps.map((step: GraphChecklistItem): RemoteTodoStep => ({
      title: step.displayName,
      isCompleted: step.isChecked,
    })),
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

// To Do keeps a due day as midnight in the user's own zone and Graph answers in UTC, so a day set
// in To Do east of UTC arrives as the evening before (15 April in UTC+2 is 14 April 22:00 UTC).
// A UTC time that is not midnight is read back in the user's zone; midnight is the day itself.
function toDue(value: GraphDateTime | null | undefined, localZone: string): TodoDue | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  const date: string = value.dateTime.slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return undefined;
  }
  const time: string = value.dateTime.slice(11, 19);
  if (value.timeZone.toUpperCase() !== 'UTC' || time === '' || time === '00:00:00') {
    return { date };
  }
  const instant: number = Date.parse(`${date}T${time}Z`);
  if (Number.isNaN(instant)) {
    return { date };
  }
  const local: string = new Intl.DateTimeFormat('en-CA', {
    timeZone: localZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(instant);
  return /^\d{4}-\d{2}-\d{2}$/.test(local) ? { date: local } : { date };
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
  const place: number | undefined = type.startsWith('relative')
    ? places.get((recurrence.pattern.index ?? '').toLowerCase())
    : undefined;
  const until: string | undefined =
    recurrence.range?.type.toLowerCase() === 'enddate' && /^\d{4}-\d{2}-\d{2}$/.test(recurrence.range.endDate ?? '')
      ? recurrence.range.endDate
      : undefined;
  return {
    frequency,
    interval: Math.min(999, Math.max(1, Math.floor(recurrence.pattern.interval))),
    weekdays,
    ...(place === undefined ? {} : { weekOfMonth: place }),
    ...(until === undefined ? {} : { until }),
  };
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
