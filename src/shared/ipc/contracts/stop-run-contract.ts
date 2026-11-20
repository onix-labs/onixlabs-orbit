import { booleanResultSchema } from '../../ai/boolean-result-schema';
import type { ConversationRequest } from '../../ai/conversation-request';
import { conversationRequestSchema } from '../../ai/conversation-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Stops the agent running in a conversation.
 */
export const stopRunContract: InvokeContract<ConversationRequest, boolean> = {
  channel: IpcChannel.AiStopRun,
  request: conversationRequestSchema,
  response: booleanResultSchema,
};
