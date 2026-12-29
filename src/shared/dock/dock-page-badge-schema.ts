import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DockPageBadge } from './dock-page-badge';

/**
 * Checks a {@link DockPageBadge}.
 */
export const dockPageBadgeSchema: ZodType<DockPageBadge> = z.strictObject({
  count: z.union([z.number().int().min(0).max(1_000_000), z.undefined()]),
});
