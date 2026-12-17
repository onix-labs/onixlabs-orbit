import type { ChatFileKind } from './chat-file-kind';

/**
 * A picture or a text file the user added to a question, kept with their message so every later
 * call sends it the same way.
 */
export interface ChatFile {
  readonly kind: ChatFileKind;
  /** The file's name, as the chip shows it. */
  readonly name: string;
  /** Its type, such as `image/png` or `text/markdown`. */
  readonly mediaType: string;
  /**
   * A picture's bytes in base64; a text file's text, which is fenced as untrusted once the main
   * process keeps it.
   */
  readonly content: string;
}
