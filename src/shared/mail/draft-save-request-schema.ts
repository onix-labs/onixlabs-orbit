import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DraftSaveRequest } from './draft-save-request';
import { localDraftIdSchema } from './local-draft-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import { outgoingMailSchema } from './outgoing-mail-schema';

/**
 * Checks a {@link DraftSaveRequest}.
 */
export const draftSaveRequestSchema: ZodType<DraftSaveRequest> = z.strictObject({
  localId: localDraftIdSchema.optional(),
  remoteId: mailMessageIdSchema.optional(),
  mail: outgoingMailSchema,
});
