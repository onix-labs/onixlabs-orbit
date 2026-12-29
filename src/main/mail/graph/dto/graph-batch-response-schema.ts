import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphBatchResponseDto } from './graph-batch-response-dto';

/**
 * Checks a {@link GraphBatchResponseDto}.
 */
export const graphBatchResponseSchema: ZodType<GraphBatchResponseDto> = z.object({
  responses: z.array(z.object({ id: z.string(), status: z.int(), body: z.unknown().optional() })).max(20),
});
