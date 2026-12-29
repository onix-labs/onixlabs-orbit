import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AddAttachmentRequest } from './add-attachment-request';
import { noteLimits } from './note-limits';

// Base64 grows the bytes by a third; the decoded size is checked again in the main process.
const maximumDataUrlLength: number = Math.ceil((noteLimits.attachmentBytes * 4) / 3) + 64;

/**
 * Checks an {@link AddAttachmentRequest}: only images, as base64 `data:` addresses.
 */
export const addAttachmentRequestSchema: ZodType<AddAttachmentRequest> = z.strictObject({
  fileName: z.string().trim().min(1).max(255),
  dataUrl: z
    .string()
    .max(maximumDataUrlLength)
    .regex(/^data:image\/(png|jpeg|gif|webp|svg\+xml|avif|bmp);base64,[A-Za-z0-9+/]*={0,2}$/),
});
