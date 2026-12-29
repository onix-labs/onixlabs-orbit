import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PageText } from './page-text';

/**
 * Checks a {@link PageText}.
 */
export const pageTextSchema: ZodType<PageText> = z.strictObject({
  token: z.string().min(16).max(64),
  text: z.string().max(200_000),
  isTruncated: z.boolean(),
});
