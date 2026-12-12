import type { TodoSection } from '@shared/todos/todo-section';

/**
 * A section moved up (-1) or down (1) among its list's sections.
 */
export interface SectionMove {
  readonly section: TodoSection;
  readonly by: number;
}
