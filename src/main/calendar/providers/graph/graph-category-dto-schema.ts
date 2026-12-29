import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphCategoryDto } from './graph-category-dto';

/**
 * Checks a Graph `outlookCategory` at the boundary.
 */
export const graphCategoryDtoSchema: ZodType<GraphCategoryDto> = z.object({
  displayName: z.string().min(1).max(255),
  color: z.string().max(40).nullish(),
});
