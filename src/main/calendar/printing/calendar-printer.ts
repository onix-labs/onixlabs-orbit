/**
 * Prints a view of the calendar, or makes a PDF of it, from a document the window built.
 */
export abstract class CalendarPrinter {
  /** Opens the system's print dialog, which also saves as PDF on the Mac. */
  public abstract print(html: string): Promise<void>;
  public abstract toPdf(html: string): Promise<Uint8Array>;
}
