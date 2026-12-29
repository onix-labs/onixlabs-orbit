import * as z from 'zod';
import type { ZodType } from 'zod';

import { quickAddShortcutSchema } from './quick-add-shortcut-schema';
import type { SetQuickAddShortcutRequest } from './set-quick-add-shortcut-request';

/**
 * Checks a {@link SetQuickAddShortcutRequest}.
 */
export const setQuickAddShortcutRequestSchema: ZodType<SetQuickAddShortcutRequest> = z.strictObject({
  shortcut: quickAddShortcutSchema,
});
