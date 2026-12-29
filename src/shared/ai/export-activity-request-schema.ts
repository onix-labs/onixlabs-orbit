import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ExportActivityRequest } from './export-activity-request';
import { ExportFormat } from './export-format';

/**
 * Checks an {@link ExportActivityRequest}.
 */
export const exportActivityRequestSchema: ZodType<ExportActivityRequest> = z.strictObject({
  format: z.enum(ExportFormat),
});
