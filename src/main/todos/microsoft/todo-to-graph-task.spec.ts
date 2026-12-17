import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { describe, expect, it } from 'vitest';

import { TodoField } from '../todo-field';
import { todoToGraphTask } from './todo-to-graph-task';

const todo: Todo = {
  id: createTodoId(),
  listId: createTodoListId(),
  title: 'Team breakfast',
  notes: '',
  due: { date: '2026-12-07' },
  repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [], weekOfMonth: 1, until: '2027-06-30' },
  priority: TodoPriority.None,
  isFlagged: false,
  isArchived: false,
  order: 0,
  steps: [],
  tags: [],
  createdAt: '2026-11-20T09:00:00.000Z',
  updatedAt: '2026-11-20T09:00:00.000Z',
};

describe('todoToGraphTask', (): void => {
  it('stars high priority as "high" and sends every other priority as "normal", never the flag', (): void => {
    const asked: ReadonlySet<TodoField> = new Set<TodoField>([TodoField.HighPriority]);

    const sent: ReadonlyArray<unknown> = [
      TodoPriority.High,
      TodoPriority.Medium,
      TodoPriority.Low,
      TodoPriority.None,
    ].map((priority: TodoPriority): unknown => todoToGraphTask({ ...todo, priority, isFlagged: true }, asked));

    expect(sent).toEqual([
      { importance: 'high' },
      { importance: 'normal' },
      { importance: 'normal' },
      { importance: 'normal' },
    ]);
    expect(todoToGraphTask(todo, new Set<TodoField>([TodoField.Flagged]))).toEqual({});
  });

  it('writes "the first Monday" as a relative pattern, and a last day as an end-date range', (): void => {
    expect(todoToGraphTask(todo)['recurrence']).toEqual({
      pattern: { type: 'relativeMonthly', interval: 1, daysOfWeek: ['monday'], index: 'first' },
      range: { type: 'endDate', startDate: '2026-12-07', endDate: '2027-06-30' },
    });
  });

  it('writes a yearly "last Friday of November" with its month', (): void => {
    const yearly: Todo = {
      ...todo,
      due: { date: '2026-11-27' },
      repeat: { frequency: RepeatFrequency.Yearly, interval: 1, weekdays: [], weekOfMonth: -1 },
    };
    expect(todoToGraphTask(yearly)['recurrence']).toEqual({
      pattern: { type: 'relativeYearly', interval: 1, daysOfWeek: ['friday'], index: 'last', month: 11 },
      range: { type: 'noEnd', startDate: '2026-11-27' },
    });
  });
});
