/**
 * Fetches JSON over HTTPS for the main process, away from any web page's session.
 */
export abstract class HttpFetcher {
  /**
   * @param url The address.
   * @param signal Cancels the request.
   * @returns Returns the parsed JSON body.
   */
  public abstract getJson(url: string, signal: AbortSignal): Promise<unknown>;
}
