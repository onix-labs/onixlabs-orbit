import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ConversationId } from './conversation-id';
import type { ConversationOrigin } from './conversation-origin';

/**
 * One conversation in the list.
 */
export interface ConversationSummary {
  readonly id: ConversationId;
  readonly agent: OrbitPartName;
  readonly title: string;
  readonly origin: ConversationOrigin;
  readonly updatedAt: string;
  /** Whether the start of it has been shortened to fit the model. */
  readonly isShortened: boolean;
  readonly isRunning: boolean;
  /** The model chosen for this conversation; absent uses the agent's. */
  readonly model?: string | undefined;
}
