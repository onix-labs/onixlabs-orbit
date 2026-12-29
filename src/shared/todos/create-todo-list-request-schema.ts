import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CreateTodoListRequest } from './create-todo-list-request';
import { todoIconSchema } from './todo-icon-schema';
import { TodoListColour } from './todo-list-colour';

/**
 * Checks a {@link CreateTodoListRequest}.
 */
export const createTodoListRequestSchema: ZodType<CreateTodoListRequest> = z.strictObject({
  name: z.string().trim().min(1).max(200),
  colour: z.enum(TodoListColour).optional(),
  icon: todoIconSchema.optional(),
});
