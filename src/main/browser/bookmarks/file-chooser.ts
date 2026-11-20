/**
 * Asks the user for a file to read or a place to write one.
 */
export abstract class FileChooser {
  /** Answers with the chosen file, or `undefined` when cancelled. */
  public abstract chooseToOpen(title: string, extensions: ReadonlyArray<string>): Promise<string | undefined>;

  /** Answers with where to save, or `undefined` when cancelled. */
  public abstract chooseToSave(title: string, defaultName: string): Promise<string | undefined>;
}
