import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphUploadSessionDto } from './graph-upload-session-dto';

/**
 * Checks a {@link GraphUploadSessionDto}.
 */
export const graphUploadSessionSchema: ZodType<GraphUploadSessionDto> = z.object({
  uploadUrl: z.string().min(1).max(8192),
});
