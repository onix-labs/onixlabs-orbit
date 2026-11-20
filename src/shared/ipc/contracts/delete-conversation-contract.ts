import { booleanResultSchema } from '../../ai/boolean-result-schema';
import type { ConversationRequest } from '../../ai/conversation-request';
import { conversationRequestSchema } from '../../ai/conversation-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Deletes a conversation that is not running.
 */
export const deleteConversationContract: InvokeContract<ConversationRequest, boolean> = {
  channel: IpcChannel.AiDeleteConversation,
  request: conversationRequestSchema,
  response: booleanResultSchema,
};
