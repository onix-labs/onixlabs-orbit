import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ListMessagesRequest } from './list-messages-request';
import { mailFolderRefSchema } from './mail-folder-ref-schema';

/**
 * Checks a {@link ListMessagesRequest}.
 */
export const listMessagesRequestSchema: ZodType<ListMessagesRequest> = z.strictObject({
  folder: mailFolderRefSchema.optional(),
  limit: z.int().min(1).max(20_000),
});
