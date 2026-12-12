import type { OrbitPartName } from '../actions/orbit-part-name';
import type { AiConnectionId } from './ai-connection-id';

/**
 * One part's agent, as the settings page shows it. An agent runs only when it is switched on and
 * has a connection.
 */
export interface AgentSummary {
  readonly part: OrbitPartName;
  readonly name: string;
  /** Its one job, in a sentence. */
  readonly job: string;
  readonly enabled: boolean;
  readonly connectionId: AiConnectionId | undefined;
  /** The model to use; `undefined` uses the connection's default. */
  readonly model: string | undefined;
  /** The model for work it does by itself; `undefined` uses {@link model}. */
  readonly backgroundModel: string | undefined;
  /** Whether it wakes by itself when something happens in its part. */
  readonly wakesByItself: boolean;
}
