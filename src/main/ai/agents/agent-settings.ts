import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AiConnectionId } from '@shared/ai/ai-connection-id';

/**
 * One agent's switch, connection and model.
 */
export interface AgentSettings {
  readonly part: OrbitPartName;
  readonly enabled: boolean;
  readonly connectionId: AiConnectionId | undefined;
  readonly model: string | undefined;
}
