import type { Conversation } from '../../ai/conversation';
import type { ConversationRequest } from '../../ai/conversation-request';
import { conversationRequestSchema } from '../../ai/conversation-request-schema';
import { conversationSchema } from '../../ai/conversation-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Reads one conversation and its messages.
 */
export const getConversationContract: InvokeContract<ConversationRequest, Conversation> = {
  channel: IpcChannel.AiGetConversation,
  request: conversationRequestSchema,
  response: conversationSchema,
};
