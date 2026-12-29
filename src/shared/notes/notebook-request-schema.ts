import * as z from 'zod';
import type { ZodType } from 'zod';

import { notebookIdSchema } from './notebook-id-schema';
import type { NotebookRequest } from './notebook-request';

/**
 * Checks a {@link NotebookRequest}.
 */
export const notebookRequestSchema: ZodType<NotebookRequest> = z.strictObject({ id: notebookIdSchema });
