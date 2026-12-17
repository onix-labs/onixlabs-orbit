import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { describe, expect, it } from 'vitest';

import { TodoField } from '../todo-field';
import type { RemoteTodo } from './remote-todo';
import { todoFieldValue } from './todo-field-value';
import { withRemoteField } from './with-remote-field';

const todo: Todo = {
  id: createTodoId(),
  listId: createTodoListId(),
  title: 'Book the dentist',
  notes: '',
  priority: TodoPriority.None,
  isFlagged: false,
  isArchived: false,
  order: 0,
  steps: [],
  tags: [],
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedAt: '2026-12-01T09:00:00.000Z',
};

function remote(isHighPriority: boolean): RemoteTodo {
  return { remoteId: 'r1', updatedAt: '2026-12-02T09:00:00.000Z', title: todo.title, isHighPriority };
}

function priorityAfter(priority: TodoPriority, isHighPriority: boolean): TodoPriority {
  return withRemoteField({ ...todo, priority }, TodoField.HighPriority, remote(isHighPriority)).priority;
}

describe('withRemoteField for high priority', (): void => {
  it('makes any priority high when the service says high', (): void => {
    const after: ReadonlyArray<TodoPriority> = [TodoPriority.None, TodoPriority.Low, TodoPriority.Medium].map(
      (priority: TodoPriority): TodoPriority => priorityAfter(priority, true),
    );

    expect(after).toEqual([TodoPriority.High, TodoPriority.High, TodoPriority.High]);
  });

  it('lowers high to none, and leaves medium, low and none alone, when the service says not high', (): void => {
    const after: ReadonlyArray<TodoPriority> = [
      TodoPriority.High,
      TodoPriority.Medium,
      TodoPriority.Low,
      TodoPriority.None,
    ].map((priority: TodoPriority): TodoPriority => priorityAfter(priority, false));

    expect(after).toEqual([TodoPriority.None, TodoPriority.Medium, TodoPriority.Low, TodoPriority.None]);
  });

  it('compares only whether the priority is high, so medium and low agree with "not high"', (): void => {
    const values: ReadonlyArray<unknown> = [TodoPriority.Medium, TodoPriority.Low, TodoPriority.High].map(
      (priority: TodoPriority): unknown => todoFieldValue({ ...todo, priority }, TodoField.HighPriority),
    );

    expect(values).toEqual([false, false, true]);
  });
});
