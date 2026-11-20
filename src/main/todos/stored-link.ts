import type { TodoListLink } from '@shared/todos/todo-list-link';

/**
 * A list's link as stored, with where the last sync left off.
 */
export interface StoredLink extends TodoListLink {
  /** The service's own bookmark for "changes since" (a Graph delta link, a snapshot). */
  readonly syncToken?: string | undefined;
}
