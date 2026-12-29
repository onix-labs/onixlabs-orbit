import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CopiedMessage } from './copied-message';

/**
 * Checks a {@link CopiedMessage}.
 */
export const copiedMessageSchema: ZodType<CopiedMessage> = z.object({ title: z.string().max(2000) });
