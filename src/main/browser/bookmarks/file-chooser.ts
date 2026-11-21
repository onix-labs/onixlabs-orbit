/**
 * Asks the user for a file or folder to read, or a place to write a file.
 */
export abstract class FileChooser {
  /** Answers with the chosen file, or `undefined` when cancelled. */
  public abstract chooseToOpen(title: string, extensions: ReadonlyArray<string>): Promise<string | undefined>;

  /** Answers with the chosen folder, or `undefined` when cancelled. */
  public abstract chooseFolder(title: string): Promise<string | undefined>;

  /** Answers with where to save, or `undefined` when cancelled. */
  public abstract chooseToSave(title: string, defaultName: string): Promise<string | undefined>;
}
