import { z, type ZodType } from 'zod';

import { ColorScheme } from './color-scheme';
import type { OrbitSettings } from './orbit-settings';

/**
 * Checks a complete {@link OrbitSettings}.
 */
export const orbitSettingsSchema: ZodType<OrbitSettings> = z.object({
  colorScheme: z.enum(ColorScheme),
  homePage: z.url({ protocol: /^https?$/ }),
});
