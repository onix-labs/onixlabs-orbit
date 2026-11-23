/**
 * Prints a message, or makes a PDF of it, from the reading pane's own document.
 */
export abstract class MailPrinter {
  /** Opens the system's print dialog, which also saves as PDF on the Mac. */
  public abstract print(html: string): Promise<void>;
  public abstract toPdf(html: string): Promise<Uint8Array>;
}
