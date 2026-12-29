import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailVacationDto } from './gmail-vacation-dto';

/**
 * Checks a {@link GmailVacationDto}.
 */
export const gmailVacationSchema: ZodType<GmailVacationDto> = z.object({
  enableAutoReply: z.boolean().optional(),
  responseSubject: z.string().max(10_000).optional(),
  responseBodyPlainText: z.string().max(200_000).optional(),
  responseBodyHtml: z.string().max(200_000).optional(),
  restrictToContacts: z.boolean().optional(),
  restrictToDomain: z.boolean().optional(),
  startTime: z
    .string()
    .regex(/^\d{1,16}$/)
    .optional(),
  endTime: z
    .string()
    .regex(/^\d{1,16}$/)
    .optional(),
});
