import * as z from 'zod';

import type { AiConnection } from '../../ai/ai-connection';
import { aiConnectionSchema } from '../../ai/ai-connection-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the AI connections, without their keys.
 */
export const listAiConnectionsContract: InvokeContract<EmptyRequest, ReadonlyArray<AiConnection>> = {
  channel: IpcChannel.AiListConnections,
  request: emptyRequestSchema,
  response: z.array(aiConnectionSchema),
};
