import type { ChatMessage } from './chat-message';
import type { ConversationSummary } from './conversation-summary';

/**
 * A conversation and every message in it.
 */
export interface Conversation {
  readonly summary: ConversationSummary;
  readonly messages: ReadonlyArray<ChatMessage>;
}
