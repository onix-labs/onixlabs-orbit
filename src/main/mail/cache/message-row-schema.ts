import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MessageRow } from './message-row';

/**
 * Checks a {@link MessageRow}.
 */
export const messageRowSchema: ZodType<MessageRow> = z.object({
  accountId: z.string(),
  id: z.string(),
  folderId: z.string(),
  threadId: z.string(),
  fromName: z.string(),
  fromAddress: z.string(),
  toJson: z.string(),
  subject: z.string(),
  preview: z.string(),
  receivedAt: z.string(),
  isRead: z.number(),
  isFlagged: z.number(),
  hasAttachments: z.number(),
  category: z.string().nullable(),
});
