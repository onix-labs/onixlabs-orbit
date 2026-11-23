import { z, type ZodType } from 'zod';

import type { OutboxNotice } from './outbox-notice';

/**
 * Checks an {@link OutboxNotice}.
 */
export const outboxNoticeSchema: ZodType<OutboxNotice> = z.strictObject({ text: z.string().max(1000) });
