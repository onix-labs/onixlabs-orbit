import * as z from 'zod';
import type { ZodType } from 'zod';

import { accountIdSchema } from '../accounts/account-id-schema';
import type { DraftRef } from './draft-ref';
import { localDraftIdSchema } from './local-draft-id-schema';
import { mailMessageIdSchema } from './mail-message-id-schema';

/**
 * Checks a {@link DraftRef}.
 */
export const draftRefSchema: ZodType<DraftRef> = z.strictObject({
  accountId: accountIdSchema,
  localId: localDraftIdSchema.optional(),
  remoteId: mailMessageIdSchema.optional(),
});
