/**
 * Opens an address in the user's default browser.
 */
export abstract class ExternalOpener {
  public abstract open(url: string): Promise<void>;
}
