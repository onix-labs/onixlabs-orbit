import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SiteIcon } from './site-icon';

/** Large enough for a 256-pixel PNG; anything bigger is not an icon. */
const maximumLength: number = 400_000;

/**
 * Checks a site's icon: a host and a base64 `data:` image, never an address to load.
 */
export const siteIconSchema: ZodType<SiteIcon> = z.object({
  host: z.string().min(1).max(253),
  iconUrl: z
    .string()
    .max(maximumLength)
    .regex(/^data:image\/[a-z0-9.+-]+;base64,[A-Za-z0-9+/=]+$/),
});
