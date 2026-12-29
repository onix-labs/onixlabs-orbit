import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a scheduled message's id: `local:` and a number, or `remote:` and a UUID.
 */
export const scheduledMailIdSchema: ZodType<string> = z.string().regex(/^(local:\d{1,12}|remote:[0-9a-f-]{36})$/);
