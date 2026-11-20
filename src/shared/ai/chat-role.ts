/**
 * Who a message in a conversation is from.
 */
export enum ChatRole {
  User = 'user',
  Assistant = 'assistant',
  /** The results of the tools the assistant called in the message before. */
  Tool = 'tool',
}
