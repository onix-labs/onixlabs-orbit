import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodoStepChange } from './todo-step-change';
import { todoStepIdSchema } from './todo-step-id-schema';

/**
 * Checks a {@link TodoStepChange}.
 */
export const todoStepChangeSchema: ZodType<TodoStepChange> = z.strictObject({
  id: todoStepIdSchema.optional(),
  title: z.string().trim().min(1).max(1000),
  isCompleted: z.boolean(),
});
