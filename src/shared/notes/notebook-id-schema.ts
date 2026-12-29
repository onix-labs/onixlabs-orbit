import * as z from 'zod';
import type { ZodType } from 'zod';

import { isNotebookId } from './is-notebook-id';
import type { NotebookId } from './notebook-id';

/**
 * Checks a {@link NotebookId}.
 */
export const notebookIdSchema: ZodType<NotebookId> = z.custom<NotebookId>(isNotebookId, {
  message: 'Not a notebook id.',
});
