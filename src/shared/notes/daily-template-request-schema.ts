import * as z from 'zod';
import type { ZodType } from 'zod';

import type { DailyTemplateRequest } from './daily-template-request';

/**
 * Checks a {@link DailyTemplateRequest}.
 */
export const dailyTemplateRequestSchema: ZodType<DailyTemplateRequest> = z.strictObject({
  id: z.number().int().positive().optional(),
});
