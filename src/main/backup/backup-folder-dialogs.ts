/**
 * The system's folder picker and file manager, as backing up uses them.
 */
export abstract class BackupFolderDialogs {
  /**
   * @param startIn The folder the picker opens on.
   * @returns Returns the chosen folder, or `undefined` when the user cancels.
   */
  public abstract pick(startIn: string): Promise<string | undefined>;

  /** Shows a folder in the Finder (or the system's file manager). */
  public abstract show(folder: string): Promise<void>;
}
