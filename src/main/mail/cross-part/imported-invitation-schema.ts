import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportedInvitation } from './imported-invitation';

/**
 * Checks the answer of `calendar.import-invitation` before mail relies on it.
 */
export const importedInvitationSchema: ZodType<ImportedInvitation> = z.object({
  eventId: z.string().optional(),
  title: z.string(),
  start: z.string(),
  isNew: z.boolean(),
  isCancelled: z.boolean(),
});
