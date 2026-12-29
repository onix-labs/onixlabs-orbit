import * as z from 'zod';
import type { ZodType } from 'zod';

import { EventAttachmentRisk } from '../models/event-attachment-risk';
import type { OpenAttachmentResult } from './open-attachment-result';

/**
 * Checks an {@link OpenAttachmentResult}.
 */
export const openAttachmentResultSchema: ZodType<OpenAttachmentResult> = z.strictObject({
  isOpened: z.boolean(),
  risk: z.enum(EventAttachmentRisk).optional(),
});
