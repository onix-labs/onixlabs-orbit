import * as z from 'zod';
import type { ZodType } from 'zod';

import type { EmptyRequest } from './empty-request';

/**
 * Checks that a request that needs no input carried none.
 */
export const emptyRequestSchema: ZodType<EmptyRequest> = z.undefined();
