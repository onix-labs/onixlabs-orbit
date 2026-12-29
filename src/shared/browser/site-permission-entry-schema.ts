import * as z from 'zod';
import type { ZodType } from 'zod';

import { PermissionDecision } from './permission-decision';
import { SitePermission } from './site-permission';
import type { SitePermissionEntry } from './site-permission-entry';

/**
 * Checks a {@link SitePermissionEntry}.
 */
export const sitePermissionEntrySchema: ZodType<SitePermissionEntry> = z.strictObject({
  origin: z
    .string()
    .max(2000)
    .refine((value: string): boolean => /^https?:\/\/[^/]+$/i.test(value), { message: 'Not an origin.' }),
  permission: z.enum(SitePermission),
  decision: z.enum(PermissionDecision),
});
