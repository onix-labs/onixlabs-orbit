import type { ChatMessage } from '@shared/ai/chat-message';

/**
 * The messages to send, and whether any were shortened to fit.
 */
export interface ShortenedConversation {
  readonly messages: ReadonlyArray<ChatMessage>;
  readonly isShortened: boolean;
}
