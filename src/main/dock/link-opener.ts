/**
 * Opens the links a docked app opens in a new window (a shared document, a link in a chat), which
 * belong in the browser rather than in the app.
 */
export abstract class LinkOpener {
  public abstract open(url: string): Promise<void>;
}
