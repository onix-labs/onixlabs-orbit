import type { TodoId } from '@shared/todos/todo-id';
import type { TodoSectionId } from '@shared/todos/todo-section-id';

/**
 * A to-do dragged to a place in a list with sections: under a section (or above them all), at a
 * place among that section's open to-dos.
 */
export interface TodoArrangement {
  readonly todoId: TodoId;
  readonly sectionId: TodoSectionId | undefined;
  readonly index: number;
}
