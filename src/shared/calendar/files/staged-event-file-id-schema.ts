import * as z from 'zod';
import type { ZodType } from 'zod';

import { isStagedEventFileId } from './is-staged-event-file-id';
import type { StagedEventFileId } from './staged-event-file-id';

/**
 * Checks a {@link StagedEventFileId}.
 */
export const stagedEventFileIdSchema: ZodType<StagedEventFileId> = z.custom<StagedEventFileId>(isStagedEventFileId, {
  message: 'Not a staged event file id.',
});
