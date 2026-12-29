import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodoStepDraft } from './todo-step-draft';

/**
 * Checks a {@link TodoStepDraft}.
 */
export const todoStepDraftSchema: ZodType<TodoStepDraft> = z.strictObject({
  title: z.string().trim().min(1).max(1000),
  isCompleted: z.boolean().optional(),
});
