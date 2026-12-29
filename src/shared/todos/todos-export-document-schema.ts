import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoListSchema } from './todo-list-schema';
import { todoSchema } from './todo-schema';
import { todoSectionSchema } from './todo-section-schema';
import type { TodosExportDocument } from './todos-export-document';

/**
 * Checks a {@link TodosExportDocument}, such as a file the user asks to import.
 */
export const todosExportDocumentSchema: ZodType<TodosExportDocument> = z.strictObject({
  format: z.literal('orbit-todos'),
  version: z.literal(1),
  exportedAt: z.iso.datetime({ offset: true }),
  lists: z.array(
    z.strictObject({
      list: todoListSchema,
      sections: z.array(todoSectionSchema).optional(),
      todos: z.array(todoSchema),
    }),
  ),
});
