/**
 * Marks a string as a conversation with an agent's id, so it cannot be confused with any other string.
 */
export interface ConversationIdBrand {
  readonly conversationIdBrand: never;
}
