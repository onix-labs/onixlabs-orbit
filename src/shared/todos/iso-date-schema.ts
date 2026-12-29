import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a calendar day written `YYYY-MM-DD`.
 */
export const isoDateSchema: ZodType<string> = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/);
