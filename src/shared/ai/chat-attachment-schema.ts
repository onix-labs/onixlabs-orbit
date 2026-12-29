import * as z from 'zod';
import type { ZodType } from 'zod';

import { AttachmentKind } from './attachment-kind';
import type { ChatAttachment } from './chat-attachment';

/**
 * Checks a {@link ChatAttachment}.
 */
export const chatAttachmentSchema: ZodType<ChatAttachment> = z.object({
  kind: z.enum(AttachmentKind),
  title: z.string(),
  content: z.string(),
});
