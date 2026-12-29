import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailServerGuess } from './mail-server-guess';
import { mailServerSettingsSchema } from './mail-server-settings-schema';

/**
 * Checks a {@link MailServerGuess}.
 */
export const mailServerGuessSchema: ZodType<MailServerGuess> = z.strictObject({
  settings: mailServerSettingsSchema,
  isKnown: z.boolean(),
});
