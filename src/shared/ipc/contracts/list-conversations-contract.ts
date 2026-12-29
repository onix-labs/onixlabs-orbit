import * as z from 'zod';

import type { ConversationListRequest } from '../../ai/conversation-list-request';
import { conversationListRequestSchema } from '../../ai/conversation-list-request-schema';
import type { ConversationSummary } from '../../ai/conversation-summary';
import { conversationSummarySchema } from '../../ai/conversation-summary-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists conversations, newest first.
 */
export const listConversationsContract: InvokeContract<ConversationListRequest, ReadonlyArray<ConversationSummary>> = {
  channel: IpcChannel.AiListConversations,
  request: conversationListRequestSchema,
  response: z.array(conversationSummarySchema),
};
