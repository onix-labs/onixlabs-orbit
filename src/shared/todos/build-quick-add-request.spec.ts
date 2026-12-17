import { describe, expect, it } from 'vitest';

import { buildQuickAddRequest } from './build-quick-add-request';
import type { CreateTodoRequest } from './create-todo-request';
import { SmartListKind } from './smart-list-kind';
import type { TodoList } from './todo-list';
import { TodoListColour } from './todo-list-colour';
import { todoListSchema } from './todo-list-schema';

function listNamed(name: string, index: number): TodoList {
  return todoListSchema.parse({
    id: `list-0000000${String(index)}-0000-4000-8000-000000000000`,
    name,
    colour: TodoListColour.Blue,
    icon: 'list',
    order: index,
    createdAt: '2026-11-20T10:00:00.000Z',
    updatedAt: '2026-11-20T10:00:00.000Z',
  });
}

// Friday 20 November 2026, 10:00 on the computer's clock.
const now: Date = new Date(2026, 10, 20, 10, 0);

describe('buildQuickAddRequest', (): void => {
  const lists: ReadonlyArray<TodoList> = [listNamed('Inbox', 1), listNamed('Work', 2)];

  it('puts a line from anywhere in the first list, with no due day', (): void => {
    const request: CreateTodoRequest | undefined = buildQuickAddRequest('Buy milk', now, lists, {});
    expect(request).toMatchObject({ listId: lists[0]?.id, todo: { title: 'Buy milk', due: undefined } });
  });

  it('follows a /list token, wherever the line was typed', (): void => {
    expect(buildQuickAddRequest('Slides /work', now, lists, { listId: lists[0]?.id })?.listId).toBe(lists[1]?.id);
  });

  it('makes a line typed in Today due today, one in Tomorrow due tomorrow, and one in Flagged flagged', (): void => {
    expect(buildQuickAddRequest('Water plants', now, lists, { smartList: SmartListKind.Today })?.todo.due).toEqual({
      date: '2026-11-20',
    });
    expect(buildQuickAddRequest('Post parcel', now, lists, { smartList: SmartListKind.Tomorrow })?.todo.due).toEqual({
      date: '2026-11-21',
    });
    expect(buildQuickAddRequest('Taxes', now, lists, { smartList: SmartListKind.Flagged })?.todo.isFlagged).toBe(true);
  });

  it('makes nothing without a list', (): void => {
    expect(buildQuickAddRequest('Buy milk', now, [], {})).toBeUndefined();
  });
});
