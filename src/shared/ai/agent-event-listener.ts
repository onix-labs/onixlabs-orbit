import type { AgentEvent } from './agent-event';

/**
 * Receives agent events.
 */
export type AgentEventListener = (event: AgentEvent) => void;
