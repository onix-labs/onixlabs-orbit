import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GoogleErrorDto } from './google-error-dto';

/**
 * Checks Google's error answer.
 */
export const googleErrorDtoSchema: ZodType<GoogleErrorDto> = z.object({
  error: z
    .object({
      message: z.string().max(4096).nullish(),
      errors: z
        .array(z.object({ reason: z.string().max(128).nullish() }))
        .max(20)
        .nullish(),
    })
    .nullish(),
});
