import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CreateFromTemplateRequest } from './create-from-template-request';
import { notebookIdSchema } from './notebook-id-schema';

/**
 * Checks a {@link CreateFromTemplateRequest}.
 */
export const createFromTemplateRequestSchema: ZodType<CreateFromTemplateRequest> = z.strictObject({
  templateId: z.number().int().positive(),
  notebookId: notebookIdSchema.optional(),
});
