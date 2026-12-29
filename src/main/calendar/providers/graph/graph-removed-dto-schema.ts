import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphRemovedDto } from './graph-removed-dto';

/**
 * Checks an item of a Graph delta answer that says an event is gone.
 */
export const graphRemovedDtoSchema: ZodType<GraphRemovedDto> = z.object({
  id: z.string().min(1).max(1024),
  '@removed': z.object({ reason: z.string().max(64).nullish() }),
});
