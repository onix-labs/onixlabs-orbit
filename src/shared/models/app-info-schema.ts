import * as z from 'zod';
import type { ZodType } from 'zod';

import type { AppInfo } from './app-info';
import { PlatformName } from './platform-name';

/**
 * Checks an {@link AppInfo}.
 */
export const appInfoSchema: ZodType<AppInfo> = z.object({
  name: z.string(),
  version: z.string(),
  platform: z.enum(PlatformName),
  isPackaged: z.boolean(),
});
