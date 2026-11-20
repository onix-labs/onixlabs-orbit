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
  readonly isRunning: boolean;
}
