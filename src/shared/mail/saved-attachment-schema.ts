import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SavedAttachment } from './saved-attachment';

/**
 * Checks a {@link SavedAttachment}.
 */
export const savedAttachmentSchema: ZodType<SavedAttachment> = z.object({ fileName: z.string().max(512) });
