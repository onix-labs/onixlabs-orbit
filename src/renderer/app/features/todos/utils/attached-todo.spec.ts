import { AttachmentKind } from '@shared/ai/attachment-kind';
import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { describe, expect, it } from 'vitest';

import { attachedTodo } from './attached-todo';

function todo(title: string): Todo {
  return {
    id: createTodoId(),
    listId: createTodoListId(),
    title,
    notes: '',
    priority: TodoPriority.None,
    isFlagged: false,
    isArchived: false,
    order: 0,
    steps: [],
    tags: [],
    createdAt: '2026-11-20T09:00:00.000Z',
    updatedAt: '2026-11-20T09:00:00.000Z',
  };
}

describe('attachedTodo', (): void => {
  it('names the open to-do by its id and title', (): void => {
    const open: Todo = todo('Plan the trip');

    expect(attachedTodo(open)).toEqual({
      kind: AttachmentKind.Todo,
      id: open.id,
      accountId: undefined,
      title: 'Plan the trip',
    });
  });

  it('attaches nothing when no to-do is open', (): void => {
    expect(attachedTodo(undefined)).toBeUndefined();
  });
});
