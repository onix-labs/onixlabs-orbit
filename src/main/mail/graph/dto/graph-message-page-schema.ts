import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphMessagePageDto } from './graph-message-page-dto';
import { graphMessageSchema } from './graph-message-schema';

/**
 * Checks a {@link GraphMessagePageDto}.
 */
export const graphMessagePageSchema: ZodType<GraphMessagePageDto> = z.object({
  value: z.array(graphMessageSchema),
  '@odata.nextLink': z.string().optional(),
  '@odata.deltaLink': z.string().optional(),
});
