import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GraphInlineAttachmentDto } from './graph-inline-attachment-dto';

/**
 * Checks a page of a message's inline attachments.
 */
export const graphInlineAttachmentPageSchema: ZodType<{ readonly value: ReadonlyArray<GraphInlineAttachmentDto> }> =
  z.object({
    value: z.array(
      z.object({
        id: z.string(),
        contentId: z.string().nullish(),
        size: z.number().nullish(),
        contentBytes: z.string().nullish(),
      }),
    ),
  });
