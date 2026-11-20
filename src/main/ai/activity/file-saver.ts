/**
 * Asks the user where to save a file and writes it. Behind an abstraction because it shows a
 * native dialog.
 */
export abstract class FileSaver {
  /**
   * @param suggestedName The file name to suggest.
   * @param contents What to write.
   * @returns Returns whether the user picked a place and the file was written.
   */
  public abstract save(suggestedName: string, contents: string): Promise<boolean>;
}
