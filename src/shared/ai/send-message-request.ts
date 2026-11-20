import type { OrbitPartName } from '../actions/orbit-part-name';
import type { ConversationId } from './conversation-id';

/**
 * The user asks an agent something, in a new conversation (`conversationId` of `undefined`) or an
 * existing one.
 */
export interface SendMessageRequest {
  readonly conversationId: ConversationId | undefined;
  readonly agent: OrbitPartName;
  readonly text: string;
}
