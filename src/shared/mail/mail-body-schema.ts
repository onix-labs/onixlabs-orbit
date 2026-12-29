import * as z from 'zod';
import type { ZodType } from 'zod';

import type { MailBody } from './mail-body';
import { MailBodyKind } from './mail-body-kind';

/** Bodies over 8 MB are cut short by the provider mappers, so they stay under this. */
const maximumBodyLength: number = 8 * 1024 * 1024;

/**
 * Checks a {@link MailBody}.
 */
export const mailBodySchema: ZodType<MailBody> = z.object({
  kind: z.enum(MailBodyKind),
  content: z.string().max(maximumBodyLength),
});
