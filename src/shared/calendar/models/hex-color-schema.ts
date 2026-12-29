import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks a colour written `#rrggbb`, as Orbit draws Outlook's categories.
 */
export const hexColorSchema: ZodType<string> = z.string().regex(/^#[0-9a-f]{6}$/i);
