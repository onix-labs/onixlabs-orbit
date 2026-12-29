import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ComposeSettings } from './compose-settings';

/**
 * Checks {@link ComposeSettings}.
 */
export const composeSettingsSchema: ZodType<ComposeSettings> = z.strictObject({
  isReplyBelowQuote: z.boolean(),
  undoSendSeconds: z.int().min(0).max(60),
});
