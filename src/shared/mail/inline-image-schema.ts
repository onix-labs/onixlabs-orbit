import * as z from 'zod';
import type { ZodType } from 'zod';

import type { InlineImage } from './inline-image';

/**
 * Checks an {@link InlineImage}: only a base64 PNG, JPEG, GIF or WebP, and not too big.
 */
export const inlineImageSchema: ZodType<InlineImage> = z.strictObject({
  contentId: z.string().min(1).max(256),
  dataUrl: z
    .string()
    .max(8 * 1024 * 1024)
    .regex(/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/),
});
