import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExternalUrlRequest } from './external-url-request';

/**
 * Checks an {@link ExternalUrlRequest}. The main process still applies its own allowlist.
 */
export const externalUrlRequestSchema: ZodType<ExternalUrlRequest> = z.strictObject({
  url: z.string().max(2048),
});
