import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a message fetched with `format=raw`: its whole MIME source, base64url.
 */
export const gmailRawSchema: ZodType<{ readonly raw: string }> = z.object({ raw: z.string() });
