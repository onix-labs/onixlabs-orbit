import * as z from 'zod';
import type { ZodType } from 'zod';

import type { SitePermissionEntry } from './site-permission-entry';
import { sitePermissionEntrySchema } from './site-permission-entry-schema';

/**
 * Checks a list of {@link SitePermissionEntry} values.
 */
export const sitePermissionEntriesSchema: ZodType<ReadonlyArray<SitePermissionEntry>> =
  z.array(sitePermissionEntrySchema);
