import type { OrbitPartName } from '../actions/orbit-part-name';
import type { AiConnectionId } from './ai-connection-id';

/**
 * Switches an agent on or off and picks its connection and model.
 */
export interface UpdateAgentRequest {
  readonly part: OrbitPartName;
  readonly enabled: boolean;
  readonly connectionId: AiConnectionId | undefined;
  readonly model: string | undefined;
}
