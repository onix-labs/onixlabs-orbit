import type { ConversationRequest } from '../../ai/conversation-request';
import { conversationRequestSchema } from '../../ai/conversation-request-schema';
import { doneSchema } from '../done-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lets the agent go on in a conversation it left unfinished. Its work streams in as agent events.
 */
export const continueRunContract: InvokeContract<ConversationRequest, boolean> = {
  channel: IpcChannel.AiContinueRun,
  request: conversationRequestSchema,
  response: doneSchema,
};
