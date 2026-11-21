/**
 * Reads the files in Neo's data folder, and nothing else: never writes. An abstraction over the
 * file system, so the importer is tested with fixture text.
 */
export abstract class NeoFiles {
  /**
   * @param folder The folder.
   * @param name The file's name in it, such as `bookmarks.json`.
   * @returns Returns the file's text, or `undefined` when it isn't there or can't be read.
   */
  public abstract read(folder: string, name: string): Promise<string | undefined>;
}
