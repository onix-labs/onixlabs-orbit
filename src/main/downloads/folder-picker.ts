/**
 * Asks the user for a folder with the system's picker.
 */
export abstract class FolderPicker {
  /**
   * Opens the picker.
   * @param startIn The folder the picker opens on.
   * @returns Returns the chosen folder, or `undefined` when the user cancels.
   */
  public abstract pick(startIn: string): Promise<string | undefined>;
}
