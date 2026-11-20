import type { SendMessageRequest } from '../../ai/send-message-request';
import { sendMessageRequestSchema } from '../../ai/send-message-request-schema';
import type { SendMessageResult } from '../../ai/send-message-result';
import { sendMessageResultSchema } from '../../ai/send-message-result-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Asks an agent something. The answer streams in as agent events.
 */
export const sendMessageContract: InvokeContract<SendMessageRequest, SendMessageResult> = {
  channel: IpcChannel.AiSendMessage,
  request: sendMessageRequestSchema,
  response: sendMessageResultSchema,
};
