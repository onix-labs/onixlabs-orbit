import type { ChatMessage } from '@shared/ai/chat-message';

import type { StoredConversation } from './stored-conversation';

/**
 * A conversation started in a private window, kept in memory only: its row and its messages.
 */
export interface PrivateConversation {
  readonly conversation: StoredConversation;
  readonly messages: ReadonlyArray<ChatMessage>;
}
