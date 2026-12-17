import type { ChatAttachment } from './chat-attachment';
import type { ChatFile } from './chat-file';
import type { ChatReplay } from './chat-replay';
import type { ChatRole } from './chat-role';
import type { ChatToolCall } from './chat-tool-call';
import type { ChatToolResult } from './chat-tool-result';

/**
 * One message in a conversation. One shape for every role: user and assistant messages carry
 * text, assistant messages may carry tool calls, tool messages carry their results.
 */
export interface ChatMessage {
  readonly role: ChatRole;
  readonly text: string;
  readonly toolCalls: ReadonlyArray<ChatToolCall>;
  readonly toolResults: ReadonlyArray<ChatToolResult>;
  readonly replay: ChatReplay | undefined;
  readonly at: string;
  /**
   * Set on an answer cut short when the run failed or was stopped: what had arrived is kept for the
   * user, but it is never sent back to the model.
   */
  readonly incomplete?: boolean | undefined;
  /**
   * What the user attached to this message. Optional because messages saved before attachments
   * existed have no such key.
   */
  readonly attachment?: ChatAttachment | undefined;
  /** Pictures and text files the user added to this message; absent when there are none. */
  readonly files?: ReadonlyArray<ChatFile> | undefined;
}
