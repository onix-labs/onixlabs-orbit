/**
 * Puts text on the system clipboard, and reads it back.
 */
export abstract class ClipboardWriter {
  public abstract writeText(text: string): void;

  /** What the clipboard holds as text, for Paste and Go. */
  public abstract readText(): Promise<string>;
}
