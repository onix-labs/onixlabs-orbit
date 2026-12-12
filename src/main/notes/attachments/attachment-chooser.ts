/**
 * The file chooser for attaching files to a note, shown over the window that asked (by its
 * `webContents` id).
 */
export abstract class AttachmentChooser {
  /** @returns Returns the files chosen; none when the user cancels. */
  public abstract choose(senderId: number): Promise<ReadonlyArray<string>>;
}
