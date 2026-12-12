/**
 * Asks the user where to keep a PDF of the calendar and writes it there, behind an abstraction so
 * the handlers are tested without dialogs or a disk.
 */
export abstract class CalendarPdfFiles {
  /**
   * @param suggestedName The file name to offer.
   * @param bytes The PDF.
   * @returns Returns the saved file's name, or `undefined` when the user cancelled.
   */
  public abstract save(suggestedName: string, bytes: Uint8Array): Promise<string | undefined>;
}
