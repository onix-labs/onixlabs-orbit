import * as z from 'zod';
import type { ZodType } from 'zod';

import type { NeoVisit } from './neo-visit';

/**
 * Checks one of Neo's visits (`{ url, title, visitedAt }`).
 */
export const neoVisitSchema: ZodType<NeoVisit> = z.object({
  url: z.string().max(8192),
  title: z.string().max(2000),
  visitedAt: z.number().int().positive(),
});
