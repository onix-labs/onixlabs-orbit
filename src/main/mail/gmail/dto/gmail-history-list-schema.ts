import * as z from 'zod';
import type { ZodType } from 'zod';

import type { GmailHistoryChangeDto } from './gmail-history-change-dto';
import type { GmailHistoryListDto } from './gmail-history-list-dto';

const changes: ZodType<ReadonlyArray<GmailHistoryChangeDto> | undefined> = z
  .array(z.object({ message: z.object({ id: z.string().min(1), threadId: z.string().optional() }) }))
  .optional();

/**
 * Checks a {@link GmailHistoryListDto}.
 */
export const gmailHistoryListSchema: ZodType<GmailHistoryListDto> = z.object({
  history: z
    .array(
      z.object({
        id: z.string().optional(),
        messagesAdded: changes,
        messagesDeleted: changes,
        labelsAdded: changes,
        labelsRemoved: changes,
      }),
    )
    .optional(),
  historyId: z.string().optional(),
  nextPageToken: z.string().optional(),
});
