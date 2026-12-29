import * as z from 'zod';
import type { ZodType } from 'zod';

import { isTodoStepId } from './is-todo-step-id';
import type { TodoStepId } from './todo-step-id';

/**
 * Checks a {@link TodoStepId}.
 */
export const todoStepIdSchema: ZodType<TodoStepId> = z.custom<TodoStepId>(isTodoStepId, {
  message: 'Not a step id.',
});
