import * as z from 'zod';
import type { ZodType } from 'zod';

import type { EmptyResponse } from './empty-response';

/**
 * Checks the answer of a request that answers with nothing.
 */
export const emptyResponseSchema: ZodType<EmptyResponse> = z.undefined();
