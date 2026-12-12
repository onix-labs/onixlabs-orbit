import type { SmartListKind } from './smart-list-kind';
import type { TodoListId } from './todo-list-id';

/**
 * Where a quick-add line was typed: in a list, in a smart list, or (in the quick-add window over
 * any app) nowhere in particular.
 */
export interface QuickAddPlace {
  readonly listId?: TodoListId | undefined;
  readonly smartList?: SmartListKind | undefined;
}
