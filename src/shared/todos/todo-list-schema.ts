import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoIconSchema } from './todo-icon-schema';
import type { TodoList } from './todo-list';
import { TodoListColour } from './todo-list-colour';
import { todoListIdSchema } from './todo-list-id-schema';
import { todoListLinkSchema } from './todo-list-link-schema';

/**
 * Checks a {@link TodoList}.
 */
export const todoListSchema: ZodType<TodoList> = z.strictObject({
  id: todoListIdSchema,
  name: z.string().min(1).max(200),
  colour: z.enum(TodoListColour),
  icon: todoIconSchema,
  order: z.number(),
  link: todoListLinkSchema.optional(),
  createdAt: z.iso.datetime({ offset: true }),
  updatedAt: z.iso.datetime({ offset: true }),
});
