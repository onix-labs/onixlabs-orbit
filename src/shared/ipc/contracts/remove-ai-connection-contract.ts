import * as z from 'zod';

import type { AiConnection } from '../../ai/ai-connection';
import { aiConnectionSchema } from '../../ai/ai-connection-schema';
import type { ConnectionRequest } from '../../ai/connection-request';
import { connectionRequestSchema } from '../../ai/connection-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Removes an AI connection and its key.
 */
export const removeAiConnectionContract: InvokeContract<ConnectionRequest, ReadonlyArray<AiConnection>> = {
  channel: IpcChannel.AiRemoveConnection,
  request: connectionRequestSchema,
  response: z.array(aiConnectionSchema),
};
