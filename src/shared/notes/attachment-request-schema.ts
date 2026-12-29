import * as z from 'zod';
import type { ZodType } from 'zod';

import { attachmentIdSchema } from './attachment-id-schema';
import type { AttachmentRequest } from './attachment-request';

/**
 * Checks an {@link AttachmentRequest}.
 */
export const attachmentRequestSchema: ZodType<AttachmentRequest> = z.strictObject({ id: attachmentIdSchema });
