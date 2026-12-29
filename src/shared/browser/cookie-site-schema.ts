import * as z from 'zod';
import type { ZodType } from 'zod';

import type { CookieSite } from './cookie-site';
import type { CookieSiteRequest } from './cookie-site-request';

/** Checks a {@link CookieSite}. */
export const cookieSiteSchema: ZodType<CookieSite> = z.strictObject({
  site: z.string().min(1).max(253),
  cookies: z.number().int().nonnegative(),
});

/** Checks a list of {@link CookieSite}s. */
export const cookieSitesSchema: ZodType<ReadonlyArray<CookieSite>> = z.array(cookieSiteSchema).max(100_000);

/** Checks a {@link CookieSiteRequest}: a bare site name, never an address or a pattern. */
export const cookieSiteRequestSchema: ZodType<CookieSiteRequest> = z.strictObject({
  site: z
    .string()
    .min(1)
    .max(253)
    .regex(/^[a-z0-9.-]+$/i),
});
