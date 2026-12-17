import { createTodoListId } from '@shared/todos/create-todo-list-id';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { describe, expect, it } from 'vitest';

import { todoDropKey } from './todo-drop-key';
import { todoDropTargetOf } from './todo-drop-target-of';

describe('todoDropKey and todoDropTargetOf', (): void => {
  it('round-trips a list and the smart lists that take drops', (): void => {
    const listId: TodoListId = createTodoListId();
    expect(todoDropTargetOf(todoDropKey({ listId }))).toEqual({ listId });
    expect(todoDropTargetOf(todoDropKey({ smartList: SmartListKind.Today }))).toEqual({
      smartList: SmartListKind.Today,
    });
    expect(todoDropTargetOf(todoDropKey({ smartList: SmartListKind.Tomorrow }))).toEqual({
      smartList: SmartListKind.Tomorrow,
    });
  });

  it('refuses smart lists that take no drops, and keys that are not targets', (): void => {
    expect(todoDropTargetOf('smart:completed')).toBeUndefined();
    expect(todoDropTargetOf('smart:upcoming')).toBeUndefined();
    expect(todoDropTargetOf('list:nope')).toBeUndefined();
    expect(todoDropTargetOf('garbage')).toBeUndefined();
  });
});
