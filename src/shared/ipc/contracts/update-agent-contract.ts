import type { AgentSummary } from '../../ai/agent-summary';
import { agentSummarySchema } from '../../ai/agent-summary-schema';
import type { UpdateAgentRequest } from '../../ai/update-agent-request';
import { updateAgentRequestSchema } from '../../ai/update-agent-request-schema';
import type { InvokeContract } from '../invoke-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Switches an agent on or off and picks its connection and model.
 */
export const updateAgentContract: InvokeContract<UpdateAgentRequest, AgentSummary> = {
  channel: IpcChannel.AiUpdateAgent,
  request: updateAgentRequestSchema,
  response: agentSummarySchema,
};
