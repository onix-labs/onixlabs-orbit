/**
 * Downloads a site's icon.
 */
export abstract class SiteIconFetcher {
  /**
   * @param url The icon's address.
   * @returns Returns the icon as a `data:` image, or `undefined` when there is no usable icon there.
   */
  public abstract fetch(url: string): Promise<string | undefined>;
}
