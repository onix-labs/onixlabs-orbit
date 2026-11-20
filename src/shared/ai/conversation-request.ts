import type { ConversationId } from './conversation-id';

/**
 * Names one conversation.
 */
export interface ConversationRequest {
  readonly conversationId: ConversationId;
}
