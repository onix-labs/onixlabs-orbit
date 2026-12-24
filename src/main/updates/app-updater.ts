/**
 * Downloads a newer Orbit, checks who signed it, and swaps it in.
 */
export abstract class AppUpdater {
  /**
   * Downloads the update a feed offers, and readies it to go in when Orbit closes.
   * @param feedUrl The address of the version's own feed.
   * @throws UpdateRefusedError when it is not signed as this Orbit is.
   * @throws Error when it could not be downloaded or readied.
   */
  public abstract download(feedUrl: string): Promise<void>;

  /** Closes Orbit, puts the downloaded update in and opens it. The last step of quitting. */
  public abstract restart(): void;
}
