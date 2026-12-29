import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ConnectionTestResult } from './connection-test-result';

/**
 * Checks a {@link ConnectionTestResult}.
 */
export const connectionTestResultSchema: ZodType<ConnectionTestResult> = z.object({
  ok: z.boolean(),
  message: z.string(),
  models: z.array(z.string()),
});
