/**
 * Fetches a filter list from where it is published.
 */
export abstract class FilterListFetcher {
  /**
   * @param url The list's address.
   * @param maximumBytes The most it may be; a larger list is given up on part way.
   * @returns Returns its text, or `undefined` when it couldn't be fetched or was too large.
   */
  public abstract fetch(url: string, maximumBytes: number): Promise<string | undefined>;
}
