/**
 * Opens a file in its default app.
 */
export abstract class FileOpener {
  public abstract open(path: string): Promise<void>;
}
