import type { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { AgentDefinition } from './agent-definition';
import { agentDefinitions } from './agent-definitions';

/**
 * Finds a part's agent.
 * @param part The part.
 * @returns Returns its agent; every part has one.
 */
export function findAgentDefinition(part: OrbitPartName): AgentDefinition {
  const found: AgentDefinition | undefined = agentDefinitions.find(
    (definition: AgentDefinition): boolean => definition.part === part,
  );
  if (found === undefined) {
    throw new Error(`${part} has no agent.`);
  }
  return found;
}
