import * as z from 'zod';
import type { ZodType } from 'zod';

import { localDraftIdSchema } from './local-draft-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';
import { outgoingMailSchema } from './outgoing-mail-schema';
import type { UnsentDraft } from './unsent-draft';

/**
 * Checks an {@link UnsentDraft}.
 */
export const unsentDraftSchema: ZodType<UnsentDraft> = z.strictObject({
  localId: localDraftIdSchema,
  remoteId: mailMessageIdSchema.optional(),
  mail: outgoingMailSchema,
  savedAt: z.iso.datetime({ offset: true }),
});
