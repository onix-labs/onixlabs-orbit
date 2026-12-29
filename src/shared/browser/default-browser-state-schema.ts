import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DefaultBrowserState } from './default-browser-state';

/**
 * Checks a {@link DefaultBrowserState}.
 */
export const defaultBrowserStateSchema: ZodType<DefaultBrowserState> = z.strictObject({
  isDefault: z.boolean(),
  canChange: z.boolean(),
});
