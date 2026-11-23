import { z, type ZodType } from 'zod';

import type { ComposeSettings } from './compose-settings';

/**
 * Checks {@link ComposeSettings}.
 */
export const composeSettingsSchema: ZodType<ComposeSettings> = z.strictObject({
  isReplyBelowQuote: z.boolean(),
});
