/**
 * What started a conversation.
 */
export enum ConversationOrigin {
  /** The user asked something. */
  Chat = 'chat',
  /** Something happened in the agent's part, such as new mail arriving. */
  Wake = 'wake',
}
