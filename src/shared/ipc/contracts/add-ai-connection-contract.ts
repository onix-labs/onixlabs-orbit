import type { AddConnectionRequest } from '../../ai/add-connection-request';
import { addConnectionRequestSchema } from '../../ai/add-connection-request-schema';
import type { AiConnection } from '../../ai/ai-connection';
import { aiConnectionSchema } from '../../ai/ai-connection-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Adds an AI connection; its key goes to secure storage and never comes back.
 */
export const addAiConnectionContract: InvokeContract<AddConnectionRequest, AiConnection> = {
  channel: IpcChannel.AiAddConnection,
  request: addConnectionRequestSchema,
  response: aiConnectionSchema,
};
