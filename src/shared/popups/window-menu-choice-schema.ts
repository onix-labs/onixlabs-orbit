import * as z from 'zod';
import type { ZodType } from 'zod';

/**
 * Checks the answer to a window's menu: the chosen item's id, or nothing when it was dismissed.
 */
export const windowMenuChoiceSchema: ZodType<string | undefined> = z.union([z.string().max(200), z.undefined()]);
