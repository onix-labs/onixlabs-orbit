import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphIdDto } from './graph-id-dto';

/**
 * Checks a {@link GraphIdDto}.
 */
export const graphIdSchema: ZodType<GraphIdDto> = z.object({ id: z.string().min(1) });
