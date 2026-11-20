/**
 * A one-off web server on the loopback interface that receives the browser after sign-in.
 */
export abstract class LoopbackRedirect {
  /** The address to give the provider, such as `http://127.0.0.1:53124`. */
  public abstract readonly redirectUri: string;

  /**
   * Waits for the browser to come back with a code or an error.
   * @param signal Aborts the wait (the user cancelled, or it took too long).
   * @returns Returns the query parameters the browser brought.
   */
  public abstract waitForCallback(signal: AbortSignal): Promise<URLSearchParams>;

  public abstract close(): Promise<void>;
}
