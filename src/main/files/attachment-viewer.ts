/**
 * Shows attachments (mail's and notes') outside Orbit's window: a PDF in a window of its own, and
 * files dragged out of Orbit to Finder or another app.
 */
export abstract class AttachmentViewer {
  /**
   * Opens a PDF in a window of its own, in the PDF viewer, which runs no script from the file.
   * @param path The PDF, in Orbit's own temporary folder.
   * @param title The window's title.
   */
  public abstract showPdf(path: string, title: string): Promise<void>;

  /**
   * Starts dragging a file out of a window.
   * @param path The file.
   * @param senderId The window the drag starts in.
   */
  public abstract startDrag(path: string, senderId: number): void;

  /** A new folder, of Orbit's own, for a file to preview or drag. */
  public abstract newFolder(): Promise<string>;
}
