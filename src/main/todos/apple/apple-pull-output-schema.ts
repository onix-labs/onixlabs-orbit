import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ApplePullOutput } from './apple-pull-output';

const instant: ZodType<string | null> = z.iso.datetime({ offset: true }).nullable();

/**
 * Checks what the pull script printed.
 */
export const applePullOutputSchema: ZodType<ApplePullOutput> = z.strictObject({
  missing: z.boolean(),
  reminders: z.array(
    z.strictObject({
      id: z.string().min(1).max(2048),
      name: z.string().max(10_000),
      body: z.string().max(1_000_000).nullable(),
      completed: z.boolean(),
      completionDate: instant,
      dueDate: instant,
      allDayDueDate: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .nullable(),
      remindMeDate: instant,
      priority: z.number().int().min(0).max(9),
      flagged: z.boolean().nullable(),
      modificationDate: instant,
    }),
  ),
});
