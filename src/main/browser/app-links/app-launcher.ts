/**
 * The computer's other apps, as far as links go.
 */
export abstract class AppLauncher {
  /**
   * The name of the app the system opens a link in.
   * @param url The link.
   * @returns Returns the app's name, or `undefined` when no app takes such links.
   */
  public abstract appNameFor(url: string): string | undefined;

  /** Hands a link to the system, which opens it in its app. */
  public abstract open(url: string): Promise<void>;
}
