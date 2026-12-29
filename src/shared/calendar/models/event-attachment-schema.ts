import * as z from 'zod';
import type { ZodType } from 'zod';

import type { EventAttachment } from './event-attachment';

/**
 * Checks an {@link EventAttachment}.
 */
export const eventAttachmentSchema: ZodType<EventAttachment> = z.strictObject({
  id: z.string().min(1).max(1024),
  name: z.string().max(1024),
  contentType: z.string().max(255),
  size: z.int().min(0),
  url: z
    .url({ protocol: /^https$/ })
    .max(4096)
    .optional(),
});
