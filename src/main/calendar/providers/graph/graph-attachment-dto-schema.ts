import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphAttachmentDto } from './graph-attachment-dto';
import type { GraphAttachmentPageDto } from './graph-attachment-page-dto';

/**
 * Checks one of a Graph event's attachments at the boundary. Unknown fields are dropped.
 */
export const graphAttachmentDtoSchema: ZodType<GraphAttachmentDto> = z.object({
  '@odata.type': z.string().max(128).nullish(),
  id: z.string().min(1).max(1024),
  name: z.string().max(1024).nullish(),
  contentType: z.string().max(255).nullish(),
  size: z.int().min(0).nullish(),
  isInline: z.boolean().nullish(),
  // Graph sends a file whole only up to a few megabytes; Orbit refuses more than 40 here.
  contentBytes: z
    .string()
    .max(40 * 1024 * 1024)
    .nullish(),
});

/**
 * Checks a page of a Graph event's attachments.
 */
export const graphAttachmentPageDtoSchema: ZodType<GraphAttachmentPageDto> = z.object({
  value: z.array(graphAttachmentDtoSchema).max(500).nullish(),
});
