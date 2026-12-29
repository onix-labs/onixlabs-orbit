import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphAttachmentContentDto } from './graph-attachment-content-dto';

/**
 * Checks a {@link GraphAttachmentContentDto}.
 */
export const graphAttachmentContentSchema: ZodType<GraphAttachmentContentDto> = z.object({
  '@odata.type': z.string().optional(),
  name: z.string().nullish(),
  contentType: z.string().nullish(),
  contentBytes: z.string().nullish(),
});
