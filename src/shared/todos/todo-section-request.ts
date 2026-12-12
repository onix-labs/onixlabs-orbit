import type { TodoSectionId } from './todo-section-id';

/**
 * Names one section.
 */
export interface TodoSectionRequest {
  readonly sectionId: TodoSectionId;
}
