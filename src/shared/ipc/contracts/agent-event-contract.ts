import type { AgentEvent } from '../../ai/agent-event';
import { agentEventSchema } from '../../ai/agent-event-schema';
import type { EventContract } from '../event-contract';
import { IpcChannel } from '../ipc-channel';

/**
 * Streams what an agent is doing: its answer, its tool calls, and when it stops.
 */
export const agentEventContract: EventContract<AgentEvent> = {
  channel: IpcChannel.AiAgentEvent,
  payload: agentEventSchema,
};
