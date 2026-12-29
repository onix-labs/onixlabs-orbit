import * as z from 'zod';
import type { ZodType } from 'zod';

import type { PrintRequest } from './print-request';

/**
 * Checks a {@link PrintRequest}.
 */
export const printRequestSchema: ZodType<PrintRequest> = z.strictObject({
  html: z.string().max(10 * 1024 * 1024),
  title: z.string().max(4096),
});
