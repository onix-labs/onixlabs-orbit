import type { TodoListId } from './todo-list-id';
import type { TodoSectionId } from './todo-section-id';

/**
 * A heading inside a list that groups some of its to-dos. Sections are Orbit's own: linked
 * services see the to-dos, not the sections.
 */
export interface TodoSection {
  readonly id: TodoSectionId;
  readonly listId: TodoListId;
  readonly name: string;
  /** Its place among the list's sections; smaller comes first. */
  readonly order: number;
  /** Folded away to its heading. */
  readonly isFolded: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}
