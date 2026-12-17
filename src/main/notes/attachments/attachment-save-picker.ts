/**
 * The save dialog for a copy of an attached file, shown over the window that asked (by its
 * `webContents` id).
 */
export abstract class AttachmentSavePicker {
  /** @returns Returns where to save; `undefined` when the user cancels. */
  public abstract pick(suggestedName: string, senderId: number): Promise<string | undefined>;
}
