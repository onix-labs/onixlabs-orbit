import type { SmartListKind } from './smart-list-kind';
import type { TodoListId } from './todo-list-id';

/**
 * Which to-dos to list: one list's (open and done), or a smart list's, optionally narrowed by
 * words to search for and a tag. With neither a list nor a smart list, every to-do is searched.
 */
export interface TodoQuery {
  readonly listId?: TodoListId | undefined;
  readonly smartList?: SmartListKind | undefined;
  readonly search?: string | undefined;
  readonly tag?: string | undefined;
}
