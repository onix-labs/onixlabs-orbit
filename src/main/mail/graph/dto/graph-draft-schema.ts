import { z, type ZodType } from 'zod';

import type { GraphDraftDto } from './graph-draft-dto';

/**
 * Checks a {@link GraphDraftDto}. A draft's body is at most a few megabytes; anything larger is refused.
 */
export const graphDraftSchema: ZodType<GraphDraftDto> = z.object({
  id: z.string().min(1),
  body: z
    .object({
      contentType: z.string().max(20).nullish(),
      content: z
        .string()
        .max(8 * 1024 * 1024)
        .nullish(),
    })
    .nullish(),
});
