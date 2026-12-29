import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SpellCheckOptions } from './spell-check-options';
import { spellCheckLanguageSchema } from './spell-check-language-schema';

/**
 * Checks {@link SpellCheckOptions}.
 */
export const spellCheckOptionsSchema: ZodType<SpellCheckOptions> = z.strictObject({
  available: z.array(spellCheckLanguageSchema).max(300),
  system: z.array(spellCheckLanguageSchema).max(20),
  usesSystemChecker: z.boolean(),
});
