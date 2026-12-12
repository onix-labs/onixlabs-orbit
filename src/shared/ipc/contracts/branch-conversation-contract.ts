import type { BranchConversationRequest } from '../../ai/branch-conversation-request';
import { branchConversationRequestSchema } from '../../ai/branch-conversation-request-schema';
import type { SendMessageResult } from '../../ai/send-message-result';
import { sendMessageResultSchema } from '../../ai/send-message-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks again from an earlier question, in a new conversation. The answer streams in as agent events.
 */
export const branchConversationContract: InvokeContract<BranchConversationRequest, SendMessageResult> = {
  channel: IpcChannel.AiBranchConversation,
  request: branchConversationRequestSchema,
  response: sendMessageResultSchema,
};
