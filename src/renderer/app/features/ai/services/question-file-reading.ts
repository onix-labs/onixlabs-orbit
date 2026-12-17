import type { ChatFile } from '@shared/ai/chat-file';

/**
 * A file the user picked or dropped, read for a question: the file to send, or why it can't be.
 */
export interface QuestionFileReading {
  readonly file: ChatFile | undefined;
  /** Why the file was not added, in words for the user; `undefined` when it was. */
  readonly problem: string | undefined;
}
