import * as z from 'zod';
import type { ZodType } from 'zod';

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
  certificate: z
    .strictObject({
      error: z.string().max(200),
      subject: z.string().max(1000),
      issuer: z.string().max(1000),
      validFrom: z.number(),
      validUntil: z.number(),
      fingerprint: z.string().max(200),
      canProceed: z.boolean(),
    })
    .optional(),
});
