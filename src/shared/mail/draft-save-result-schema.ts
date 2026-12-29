import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DraftSaveResult } from './draft-save-result';
import { localDraftIdSchema } from './local-draft-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link DraftSaveResult}.
 */
export const draftSaveResultSchema: ZodType<DraftSaveResult> = z.strictObject({
  localId: localDraftIdSchema,
  remoteId: mailMessageIdSchema.optional(),
  isOnAccount: z.boolean(),
});
