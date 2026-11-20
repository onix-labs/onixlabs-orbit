import type { AgentDefinition } from './agent-definition';
import { browserAgent } from './browser-agent';
import { calendarAgent } from './calendar-agent';
import { mailAgent } from './mail-agent';
import { notesAgent } from './notes-agent';
import { todosAgent } from './todos-agent';

/**
 * One agent per part, in the side strip's order. There is no central agent: one was tried before
 * and used far too many tokens.
 */
export const agentDefinitions: ReadonlyArray<AgentDefinition> = [
  browserAgent,
  mailAgent,
  calendarAgent,
  todosAgent,
  notesAgent,
];
