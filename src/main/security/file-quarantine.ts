/**
 * Marks a file Orbit wrote from the internet as "downloaded", as browsers do, so macOS checks it
 * (Gatekeeper and the "downloaded from the internet" question) before it first opens.
 */
export abstract class FileQuarantine {
  /**
   * Marks the file. Never throws: a file that can't be marked is still saved.
   * @param path The file's path.
   */
  public abstract mark(path: string): Promise<void>;
}
