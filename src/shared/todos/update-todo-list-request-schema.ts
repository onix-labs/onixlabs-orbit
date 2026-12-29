import * as z from 'zod';
import type { ZodType } from 'zod';

import { todoIconSchema } from './todo-icon-schema';
import { TodoListColour } from './todo-list-colour';
import { todoListIdSchema } from './todo-list-id-schema';
import type { UpdateTodoListRequest } from './update-todo-list-request';

/**
 * Checks an {@link UpdateTodoListRequest}.
 */
export const updateTodoListRequestSchema: ZodType<UpdateTodoListRequest> = z.strictObject({
  listId: todoListIdSchema,
  name: z.string().trim().min(1).max(200).optional(),
  colour: z.enum(TodoListColour).optional(),
  icon: todoIconSchema.optional(),
});
