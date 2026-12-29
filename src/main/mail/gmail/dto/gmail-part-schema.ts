import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailPartDto } from './gmail-part-dto';

/**
 * Checks a {@link GmailPartDto}, child parts included.
 */
export const gmailPartSchema: ZodType<GmailPartDto> = z.lazy((): ZodType<GmailPartDto> =>
  z.object({
    partId: z.string().optional(),
    mimeType: z.string().optional(),
    filename: z.string().optional(),
    headers: z.array(z.object({ name: z.string(), value: z.string() })).optional(),
    body: z
      .object({ attachmentId: z.string().optional(), size: z.number().optional(), data: z.string().optional() })
      .optional(),
    parts: z.array(gmailPartSchema).max(500).optional(),
  }),
);
