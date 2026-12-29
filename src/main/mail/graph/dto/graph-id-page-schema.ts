import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphIdPageDto } from './graph-id-page-dto';
import { graphIdSchema } from './graph-id-schema';

/**
 * Checks a {@link GraphIdPageDto}.
 */
export const graphIdPageSchema: ZodType<GraphIdPageDto> = z.object({ value: z.array(graphIdSchema).max(500) });
