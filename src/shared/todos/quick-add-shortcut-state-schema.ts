import { z, type ZodType } from 'zod';

import type { QuickAddShortcutState } from './quick-add-shortcut-state';
import { quickAddShortcutSchema } from './quick-add-shortcut-schema';

/**
 * Checks a {@link QuickAddShortcutState}.
 */
export const quickAddShortcutStateSchema: ZodType<QuickAddShortcutState> = z.strictObject({
  shortcut: quickAddShortcutSchema,
  isActive: z.boolean(),
});
