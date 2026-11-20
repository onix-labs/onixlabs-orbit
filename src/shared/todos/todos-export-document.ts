import type { ExportedTodoList } from './exported-todo-list';

/**
 * A JSON export: everything Orbit knows about the lists, so nothing is lost on the way to a backup
 * or another Orbit.
 */
export interface TodosExportDocument {
  readonly format: 'orbit-todos';
  readonly version: 1;
  readonly exportedAt: string;
  readonly lists: ReadonlyArray<ExportedTodoList>;
}
