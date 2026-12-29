import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphPageDto } from './graph-page-dto';

/**
 * Checks a page of a Graph collection; each item is checked by its own schema.
 */
export const graphPageDtoSchema: ZodType<GraphPageDto> = z.object({
  value: z.array(z.unknown()).max(1000),
  '@odata.nextLink': z.string().nullish(),
  '@odata.deltaLink': z.string().nullish(),
});
