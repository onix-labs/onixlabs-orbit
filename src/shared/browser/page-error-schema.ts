import { z, type ZodType } from 'zod';

import type { PageError } from './page-error';
import { PageErrorKind } from './page-error-kind';

/**
 * Checks a {@link PageError}.
 */
export const pageErrorSchema: ZodType<PageError> = z.strictObject({
  kind: z.enum(PageErrorKind),
  code: z.number().int(),
  description: z.string().max(200),
  url: z.string().max(8192),
});
