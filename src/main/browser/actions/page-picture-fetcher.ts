/**
 * Fetches a picture of a page through that page's own session (so it comes from the cache when
 * the page already loaded it, and a private window's stays private); Electron's in the app, a
 * stand-in in tests.
 */
export abstract class PagePictureFetcher {
  /**
   * @param contentsId The page.
   * @param address The picture's `http(s)` address.
   * @param largest The most bytes to take; a larger picture is given up.
   * @param signal Gives up on it.
   * @returns Returns the bytes, or `undefined` when the page is gone or the picture could not be had.
   */
  public abstract fetch(
    contentsId: number,
    address: string,
    largest: number,
    signal: AbortSignal,
  ): Promise<Uint8Array | undefined>;
}
