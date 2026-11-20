/**
 * Puts text on the system clipboard.
 */
export abstract class ClipboardWriter {
  public abstract writeText(text: string): void;
}
