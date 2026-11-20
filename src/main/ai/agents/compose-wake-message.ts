import type { OrbitEvent } from '@shared/events/orbit-event';

import { wrapUntrusted } from '../untrusted/wrap-untrusted';
import type { AgentDefinition } from './agent-definition';

/**
 * Writes the message that wakes an agent with a batch of events. Each event's summary and details
 * are fenced as untrusted, because they carry text from emails and invitations.
 * @param agent The agent.
 * @param events The events.
 * @param nonce Makes a fresh marker for each fence.
 * @returns Returns the message.
 */
export function composeWakeMessage(
  agent: AgentDefinition,
  events: ReadonlyArray<OrbitEvent>,
  nonce: () => string,
): string {
  const items: ReadonlyArray<string> = events.map((event: OrbitEvent, index: number): string => {
    const details: string = JSON.stringify(event.details, undefined, 2);
    return [
      `${String(index + 1)}. ${event.kind}, subject key ${JSON.stringify(event.subjectKey.slice(0, 300))}, at ${event.occurredAt}`,
      wrapUntrusted(event.kind, `${event.summary}\n${details.slice(0, 8000)}`, nonce()),
    ].join('\n');
  });
  return [agent.wakeInstruction, '', `Items (${String(events.length)}):`, ...items].join('\n');
}
