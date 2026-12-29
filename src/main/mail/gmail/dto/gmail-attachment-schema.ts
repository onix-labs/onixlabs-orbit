import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailAttachmentDto } from './gmail-attachment-dto';

/**
 * Checks a {@link GmailAttachmentDto}.
 */
export const gmailAttachmentSchema: ZodType<GmailAttachmentDto> = z.object({ data: z.string() });
