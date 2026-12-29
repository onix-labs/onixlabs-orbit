import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphUploadSessionDto } from './graph-upload-session-dto';

/**
 * Checks Graph's upload session at the boundary. Unknown fields are dropped.
 */
export const graphUploadSessionDtoSchema: ZodType<GraphUploadSessionDto> = z.object({
  uploadUrl: z.url({ protocol: /^https$/ }).max(4096),
});
