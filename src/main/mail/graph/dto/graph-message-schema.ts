import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphAttachmentDto } from './graph-attachment-dto';
import type { GraphMessageDto } from './graph-message-dto';
import type { GraphRecipientDto } from './graph-recipient-dto';

const recipient: ZodType<GraphRecipientDto> = z.object({
  emailAddress: z.object({ name: z.string().nullish(), address: z.string().nullish() }).nullish(),
});

const attachment: ZodType<GraphAttachmentDto> = z.object({
  id: z.string(),
  name: z.string().nullish(),
  contentType: z.string().nullish(),
  size: z.number().nullish(),
  isInline: z.boolean().nullish(),
});

/**
 * Checks a {@link GraphMessageDto}.
 */
export const graphMessageSchema: ZodType<GraphMessageDto> = z.object({
  id: z.string().min(1),
  conversationId: z.string().nullish(),
  subject: z.string().nullish(),
  bodyPreview: z.string().nullish(),
  from: recipient.nullish(),
  toRecipients: z.array(recipient).nullish(),
  ccRecipients: z.array(recipient).nullish(),
  replyTo: z.array(recipient).nullish(),
  receivedDateTime: z.string().nullish(),
  isRead: z.boolean().nullish(),
  flag: z.object({ flagStatus: z.string().nullish() }).nullish(),
  hasAttachments: z.boolean().nullish(),
  inferenceClassification: z.string().max(32).nullish(),
  parentFolderId: z.string().nullish(),
  body: z.object({ contentType: z.string().nullish(), content: z.string().nullish() }).nullish(),
  attachments: z.array(attachment).nullish(),
  internetMessageHeaders: z
    .array(z.object({ name: z.string(), value: z.string() }))
    .max(500)
    .nullish(),
  '@removed': z.object({ reason: z.string().optional() }).optional(),
});
