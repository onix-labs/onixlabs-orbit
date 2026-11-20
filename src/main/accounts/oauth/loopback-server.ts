import type { LoopbackHost } from './loopback-host';
import type { LoopbackRedirect } from './loopback-redirect';

/**
 * Opens {@link LoopbackRedirect}s. Behind an abstraction so sign-in is tested without sockets.
 */
export abstract class LoopbackServer {
  /**
   * Starts listening on a random free port.
   * @param host The host the redirect address names.
   * @returns Returns the redirect, listening.
   */
  public abstract open(host: LoopbackHost): Promise<LoopbackRedirect>;
}
