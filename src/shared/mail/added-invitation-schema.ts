import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AddedInvitation } from './added-invitation';

/**
 * Checks an {@link AddedInvitation}.
 */
export const addedInvitationSchema: ZodType<AddedInvitation> = z.object({
  title: z.string().max(2000),
  start: z.string().max(64),
  isNew: z.boolean(),
  isCancelled: z.boolean(),
});
