import type { TodoSectionId } from './todo-section-id';

/**
 * Renames a section, or folds or unfolds it.
 */
export interface UpdateTodoSectionRequest {
  readonly sectionId: TodoSectionId;
  readonly name?: string | undefined;
  readonly isFolded?: boolean | undefined;
}
