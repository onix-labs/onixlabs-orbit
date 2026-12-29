import * as z from 'zod';
import type { ZodType } from 'zod';

import type { WindowLock } from './window-lock';

/**
 * Checks a {@link WindowLock}.
 */
export const windowLockSchema: ZodType<WindowLock> = z.strictObject({
  keepOnTop: z.boolean(),
  pinInPlace: z.boolean(),
  lockTabs: z.boolean(),
  lockLayout: z.boolean(),
});
