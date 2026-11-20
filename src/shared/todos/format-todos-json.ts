import type { ExportedTodoList } from './exported-todo-list';
import type { TodosExportDocument } from './todos-export-document';

/**
 * Writes lists as Orbit's JSON export.
 * @param lists The lists and their to-dos.
 * @param exportedAt When, as an ISO 8601 instant.
 * @returns Returns the file's text.
 */
export function formatTodosJson(lists: ReadonlyArray<ExportedTodoList>, exportedAt: string): string {
  const document: TodosExportDocument = { format: 'orbit-todos', version: 1, exportedAt, lists };
  return `${JSON.stringify(document, undefined, 2)}\n`;
}
