import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from '../notes/attachment-id-schema';
import type { TodoAttachment } from './todo-attachment';

/**
 * Checks a {@link TodoAttachment}.
 */
export const todoAttachmentSchema: ZodType<TodoAttachment> = z.strictObject({
  id: attachmentIdSchema,
  fileName: z.string(),
  mediaType: z.string(),
  size: z.number().int().nonnegative(),
  addedAt: z.string(),
});
