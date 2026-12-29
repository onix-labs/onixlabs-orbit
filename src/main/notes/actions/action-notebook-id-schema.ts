import { isNotebookId } from '@shared/notes/is-notebook-id';
import type { NotebookId } from '@shared/notes/notebook-id';
import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a notebook id in an action's input, as a pattern an AI model can see.
 */
export const actionNotebookIdSchema: ZodType<NotebookId> = z
  .string()
  .regex(/^notebook-[0-9a-f-]{36}$/)
  .transform((value: string, context: z.RefinementCtx): NotebookId => {
    if (!isNotebookId(value)) {
      context.addIssue({ code: 'custom', message: 'Not a notebook id.' });
      return z.NEVER;
    }
    return value;
  });
