import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ImportInvitationInput } from './import-invitation-input';

/**
 * Checks the input of `calendar.import-invitation`.
 */
export const importInvitationInputSchema: ZodType<ImportInvitationInput> = z.strictObject({
  ics: z.string().min(20).max(2_000_000).describe('The text/calendar attachment of the email, as it is.'),
});
