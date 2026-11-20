import type { ZodSafeParseResult } from 'zod';

import type { ExportedTodoList } from './exported-todo-list';
import type { ImportedTodoList } from './imported-todo-list';
import type { Todo } from './todo';
import { todoToDraft } from './todo-to-draft';
import { TodoFileError } from './todo-file-error';
import type { TodosExportDocument } from './todos-export-document';
import { todosExportDocumentSchema } from './todos-export-document-schema';

/**
 * Reads Orbit's JSON export.
 * @param text The file's text.
 * @returns Returns its lists, in order, each with its to-dos in order.
 * @throws TodoFileError when it is not an Orbit export.
 */
export function parseTodosJson(text: string): ReadonlyArray<ImportedTodoList> {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error: unknown) {
    throw new TodoFileError('The file is not JSON.', { cause: error });
  }
  const result: ZodSafeParseResult<TodosExportDocument> = todosExportDocumentSchema.safeParse(raw);
  if (!result.success) {
    throw new TodoFileError('The file is not an Orbit to-do export.', { cause: result.error });
  }
  return result.data.lists.map((exported: ExportedTodoList): ImportedTodoList => ({
    name: exported.list.name,
    colour: exported.list.colour,
    icon: exported.list.icon,
    todos: [...exported.todos].sort((first: Todo, second: Todo): number => first.order - second.order).map(todoToDraft),
  }));
}
