import type { OrbitPartName } from '@shared/actions/orbit-part-name';

/**
 * The question the user asks at the end of the setup, and the agent to ask.
 */
export interface FirstQuestion {
  readonly agent: OrbitPartName;
  readonly text: string;
}
