import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphList } from './graph-list';

/**
 * Checks a list from Graph.
 */
export const graphListSchema: ZodType<GraphList> = z.looseObject({
  id: z.string().min(1).max(2048),
  displayName: z.string().max(1000),
});
