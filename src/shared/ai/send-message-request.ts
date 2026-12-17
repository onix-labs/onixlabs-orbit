import type { OrbitPartName } from '../actions/orbit-part-name';
import type { AttachedItem } from './attached-item';
import type { ChatFile } from './chat-file';
import type { ConversationId } from './conversation-id';

/**
 * The user asks an agent something, in a new conversation (`conversationId` of `undefined`) or an
 * existing one.
 */
export interface SendMessageRequest {
  readonly conversationId: ConversationId | undefined;
  readonly agent: OrbitPartName;
  readonly text: string;
  /** What the user is looking at, when the question is about it; absent when nothing is attached. */
  readonly attached?: AttachedItem | undefined;
  /** Pictures and text files the user added to the question; absent when there are none. */
  readonly files?: ReadonlyArray<ChatFile> | undefined;
  /**
   * The model to answer with, from the agent's connection; it stays the conversation's model. Absent
   * keeps the conversation's, or for a new one the agent's.
   */
  readonly model?: string | undefined;
  /**
   * Whether it is asked from a private window. A new conversation it starts is then kept in memory
   * only and never saved; an existing conversation keeps what it was.
   */
  readonly isPrivate?: boolean | undefined;
}
