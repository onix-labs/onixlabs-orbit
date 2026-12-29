import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailProfileDto } from './gmail-profile-dto';

/**
 * Checks a {@link GmailProfileDto}.
 */
export const gmailProfileSchema: ZodType<GmailProfileDto> = z.object({ historyId: z.string().min(1) });
