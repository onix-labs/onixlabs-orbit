import type { AiConnection } from '../../ai/ai-connection';
import { aiConnectionSchema } from '../../ai/ai-connection-schema';
import type { UpdateConnectionRequest } from '../../ai/update-connection-request';
import { updateConnectionRequestSchema } from '../../ai/update-connection-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Edits an AI connection.
 */
export const updateAiConnectionContract: InvokeContract<UpdateConnectionRequest, AiConnection> = {
  channel: IpcChannel.AiUpdateConnection,
  request: updateConnectionRequestSchema,
  response: aiConnectionSchema,
};
