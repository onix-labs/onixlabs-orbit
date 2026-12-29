import * as z from 'zod';

import type { AgentSummary } from '../../ai/agent-summary';
import { agentSummarySchema } from '../../ai/agent-summary-schema';
import { emptyRequestSchema } from '../empty-request-schema';
import type { EmptyRequest } from '../empty-request';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Lists the agents and their settings.
 */
export const listAgentsContract: InvokeContract<EmptyRequest, ReadonlyArray<AgentSummary>> = {
  channel: IpcChannel.AiListAgents,
  request: emptyRequestSchema,
  response: z.array(agentSummarySchema),
};
