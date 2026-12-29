import * as z from 'zod';
import type { ZodType } from 'zod';

import { SitePermission } from './site-permission';
import type { SitePermissionKey } from './site-permission-key';

/**
 * Checks a {@link SitePermissionKey}.
 */
export const sitePermissionKeySchema: ZodType<SitePermissionKey> = z.strictObject({
  origin: z.string().min(1).max(2000),
  permission: z.enum(SitePermission),
});
