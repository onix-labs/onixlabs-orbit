import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TodoDue } from './todo-due';

/**
 * Checks a {@link TodoDue}.
 */
export const todoDueSchema: ZodType<TodoDue> = z.strictObject({
  date: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/),
  time: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .optional(),
  timeZone: z.string().min(1).max(64).optional(),
});
