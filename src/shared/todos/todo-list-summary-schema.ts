import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoIconSchema } from './todo-icon-schema';
import { TodoListColour } from './todo-list-colour';
import { todoListIdSchema } from './todo-list-id-schema';
import { todoListLinkSchema } from './todo-list-link-schema';
import type { TodoListSummary } from './todo-list-summary';

/**
 * Checks a {@link TodoListSummary}.
 */
export const todoListSummarySchema: ZodType<TodoListSummary> = z.strictObject({
  id: todoListIdSchema,
  name: z.string().min(1).max(200),
  colour: z.enum(TodoListColour),
  icon: todoIconSchema,
  order: z.number(),
  link: todoListLinkSchema.optional(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
  openCount: z.int().min(0),
});
