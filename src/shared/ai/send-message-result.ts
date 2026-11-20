import type { ConversationId } from './conversation-id';

/**
 * The conversation a message went to. The answer streams in as agent events.
 */
export interface SendMessageResult {
  readonly conversationId: ConversationId;
}
