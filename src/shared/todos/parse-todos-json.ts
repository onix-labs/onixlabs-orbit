import type { ZodSafeParseResult } from 'zod';

import type { ExportedTodoList } from './exported-todo-list';
import type { ImportedTodoList } from './imported-todo-list';
import type { Todo } from './todo';
import type { TodoDraft } from './todo-draft';
import type { TodoSection } from './todo-section';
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
  return result.data.lists.map((exported: ExportedTodoList): ImportedTodoList => {
    const sections: ReadonlyArray<TodoSection> = [...(exported.sections ?? [])].sort(
      (first: TodoSection, second: TodoSection): number => first.order - second.order,
    );
    const nameOf: (todo: Todo) => string | undefined = (todo: Todo): string | undefined =>
      sections.find((section: TodoSection): boolean => section.id === todo.sectionId)?.name;
    return {
      name: exported.list.name,
      colour: exported.list.colour,
      icon: exported.list.icon,
      sections: sections.map((section: TodoSection): string => section.name),
      todos: [...exported.todos]
        .sort((first: Todo, second: Todo): number => first.order - second.order)
        .map((todo: Todo): TodoDraft => ({ ...todoToDraft(todo), section: nameOf(todo) })),
    };
  });
}
