/**
 * Says which User-Agent a page sends for an address. The browser's {@link UserAgentPolicy} picks
 * per site; a docked app sends the one identity its user chose, wherever it goes.
 */
export abstract class UserAgentSource {
  public abstract userAgentFor(url: string): string;
}
