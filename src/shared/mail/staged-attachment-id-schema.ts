import * as z from 'zod';
import type { ZodType } from 'zod';

import { isStagedAttachmentId } from './is-staged-attachment-id';
import type { StagedAttachmentId } from './staged-attachment-id';

/**
 * Checks a {@link StagedAttachmentId}.
 */
export const stagedAttachmentIdSchema: ZodType<StagedAttachmentId> = z.custom<StagedAttachmentId>(
  isStagedAttachmentId,
  { message: 'Not a staged attachment id.' },
);
