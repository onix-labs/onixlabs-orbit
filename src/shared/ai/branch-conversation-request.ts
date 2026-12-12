import type { ConversationId } from './conversation-id';

/**
 * Asks again from one of the user's questions in a conversation, with the words given, in a new
 * conversation that starts with everything before that question.
 */
export interface BranchConversationRequest {
  readonly conversationId: ConversationId;
  /** The question's place among the conversation's messages. */
  readonly messageIndex: number;
  readonly text: string;
  /** The model for the new conversation; absent keeps the one the conversation used. */
  readonly model?: string | undefined;
}
