import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from './attachment-id-schema';
import type { AttachmentData } from './attachment-data';

/**
 * Checks an {@link AttachmentData}. Only image `data:` addresses pass, so nothing else can reach
 * an `<img>`.
 */
export const attachmentDataSchema: ZodType<AttachmentData> = z.object({
  id: attachmentIdSchema,
  dataUrl: z.string().regex(/^data:image\/(png|jpeg|gif|webp|svg\+xml|avif|bmp);base64,[A-Za-z0-9+/]*={0,2}$/),
});
