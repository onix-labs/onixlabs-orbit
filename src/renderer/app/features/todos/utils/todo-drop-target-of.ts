import { isTodoListId } from '@shared/todos/is-todo-list-id';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { TodoQuery } from '@shared/todos/todo-query';

import { dropSmartLists } from './drop-smart-lists';

/**
 * Reads a sidebar entry's `data-todo-drop` key back.
 * @param key The key, as {@link todoDropKey} wrote it.
 * @returns Returns the list or smart list, or `undefined` for a key that is not a drop target.
 */
export function todoDropTargetOf(key: string): TodoQuery | undefined {
  const [kind, value]: ReadonlyArray<string | undefined> = key.split(':');
  if (kind === 'list' && isTodoListId(value)) {
    return { listId: value };
  }
  const smartList: SmartListKind | undefined = Object.values(SmartListKind).find(
    (candidate: SmartListKind): boolean => candidate === value,
  );
  return kind === 'smart' && smartList !== undefined && dropSmartLists.has(smartList) ? { smartList } : undefined;
}
