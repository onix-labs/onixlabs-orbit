import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodoStep } from './todo-step';
import { todoStepIdSchema } from './todo-step-id-schema';

/**
 * Checks a {@link TodoStep}.
 */
export const todoStepSchema: ZodType<TodoStep> = z.strictObject({
  id: todoStepIdSchema,
  title: z.string().max(1000),
  isCompleted: z.boolean(),
});
