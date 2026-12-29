import * as z from 'zod';
import type { ZodType } from 'zod';

import type { RevisionRequest } from './revision-request';

/**
 * Checks a {@link RevisionRequest}.
 */
export const revisionRequestSchema: ZodType<RevisionRequest> = z.strictObject({ id: z.number().int().positive() });
