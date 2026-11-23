/**
 * Asks the user where to save a file, in the system's save dialog.
 */
export abstract class SaveLocationPicker {
  /**
   * @param suggestedName The name to start from, already made safe.
   * @param senderId The window that asked, to show the dialog over it.
   * @returns Returns the chosen path, or `undefined` when cancelled.
   */
  public abstract pick(suggestedName: string, senderId: number): Promise<string | undefined>;
}
