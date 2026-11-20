/**
 * The files downloads are written to. An abstraction over the file system and Electron's `shell`,
 * so the download manager can be tested without either. Every call is asynchronous, so the main
 * process never waits on the disk.
 */
export abstract class DownloadFiles {
  /** The size of a file, or `undefined` when there is no file there. */
  public abstract size(path: string): Promise<number | undefined>;

  /** The names of the entries in a folder, or none when the folder can't be read. */
  public abstract names(folder: string): Promise<ReadonlyArray<string>>;

  /** Opens a file in its default app. Rejects when the system can't. */
  public abstract open(path: string): Promise<void>;

  /** Shows a file in the Finder (or the system's file manager). */
  public abstract reveal(path: string): void;

  /**
   * Keeps what is in a file at a second path that outlives the first being deleted (a hard link,
   * or a copy where links are not possible). Replaces anything already at the second path.
   * @returns Returns `false` when it couldn't.
   */
  public abstract keep(path: string, keptPath: string): Promise<boolean>;

  /** Moves a file, replacing anything already at the new path. Rejects when it can't. */
  public abstract move(from: string, to: string): Promise<void>;

  /** Deletes a file, if it is there. */
  public abstract remove(path: string): Promise<void>;
}
