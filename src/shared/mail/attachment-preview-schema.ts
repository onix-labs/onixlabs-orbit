import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AttachmentPreview } from './attachment-preview';
import { AttachmentPreviewKind } from './attachment-preview-kind';

/**
 * Checks an {@link AttachmentPreview}: a picture only as a base64 PNG, JPEG, GIF or WebP.
 */
export const attachmentPreviewSchema: ZodType<AttachmentPreview> = z.strictObject({
  kind: z.enum(AttachmentPreviewKind),
  name: z.string().max(1024),
  dataUrl: z
    .string()
    .max(15 * 1024 * 1024)
    .regex(/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/]+=*$/)
    .optional(),
  text: z
    .string()
    .max(1024 * 1024)
    .optional(),
});
