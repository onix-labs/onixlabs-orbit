import * as z from 'zod';
import type { ZodType } from 'zod';

import { isLocalDraftId } from './is-local-draft-id';
import type { LocalDraftId } from './local-draft-id';

/**
 * Checks a {@link LocalDraftId}.
 */
export const localDraftIdSchema: ZodType<LocalDraftId> = z.custom<LocalDraftId>(isLocalDraftId, {
  message: 'Not a draft id.',
});
