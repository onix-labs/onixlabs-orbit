/**
 * Lays out a note's standalone page (see `noteHtmlDocument`) on paper: through the system's print
 * dialog, or as a PDF.
 */
export abstract class NotePrinter {
  /** Opens the system's print dialog; it answers once the page is ready and the dialog asked for. */
  public abstract print(html: string): Promise<void>;

  public abstract toPdf(html: string): Promise<Uint8Array>;
}
