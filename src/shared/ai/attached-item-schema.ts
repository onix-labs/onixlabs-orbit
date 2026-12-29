import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AttachedItem } from './attached-item';
import { AttachmentKind } from './attachment-kind';

/**
 * Checks an {@link AttachedItem}.
 */
export const attachedItemSchema: ZodType<AttachedItem> = z.strictObject({
  kind: z.enum(AttachmentKind),
  id: z.string().min(1).max(1024),
  accountId: z.union([z.string().min(1).max(1024), z.undefined()]),
  title: z.string().max(500),
  occurrenceStart: z.string().min(1).max(64).optional(),
});
