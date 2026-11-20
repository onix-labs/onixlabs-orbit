import type { OrbitPartName } from '../actions/orbit-part-name';

/**
 * Lists conversations, of one agent or of all.
 */
export interface ConversationListRequest {
  readonly agent: OrbitPartName | undefined;
}
