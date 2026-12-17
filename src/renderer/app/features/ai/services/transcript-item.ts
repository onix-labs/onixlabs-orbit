import type { ChatAttachment } from '@shared/ai/chat-attachment';
import type { ChatFile } from '@shared/ai/chat-file';
import type { ChatToolCall } from '@shared/ai/chat-tool-call';
import type { ChatToolResult } from '@shared/ai/chat-tool-result';

import type { TranscriptItemKind } from './transcript-item-kind';

/**
 * One line of the transcript: some text, or a tool call with its result once it has one.
 */
export interface TranscriptItem {
  readonly key: string;
  readonly kind: TranscriptItemKind;
  readonly text: string;
  readonly call: ChatToolCall | undefined;
  readonly result: ChatToolResult | undefined;
  /** For the user's saved questions, their place among the conversation's messages. */
  readonly messageIndex: number | undefined;
  /** An answer cut short by a failure or a stop. */
  readonly incomplete: boolean;
  /** What the user attached to their message; only user lines carry one. */
  readonly attachment?: ChatAttachment | undefined;
  /** The pictures and text files the user added to their message; only user lines carry them. */
  readonly files?: ReadonlyArray<ChatFile> | undefined;
}
