import * as z from 'zod';
import type { ZodType } from 'zod';

import type { TemplateRequest } from './template-request';

/**
 * Checks a {@link TemplateRequest}.
 */
export const templateRequestSchema: ZodType<TemplateRequest> = z.strictObject({
  id: z.number().int().positive(),
});
