import * as z from 'zod';
import type { ZodType } from 'zod';

import type { ConversationListRequest } from './conversation-list-request';
import { orbitPartNameSchema } from './orbit-part-name-schema';

/**
 * Checks a {@link ConversationListRequest}.
 */
export const conversationListRequestSchema: ZodType<ConversationListRequest> = z.strictObject({
  agent: z.union([orbitPartNameSchema, z.undefined()]),
});
