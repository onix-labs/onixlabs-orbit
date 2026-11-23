import { isIP } from 'node:net';

/** Upgrades remembered at once; far more than are ever on their way. */
const mostAttempts: number = 200;
/** How long a plain address just tried securely is let through, so a site sending it back can't loop. */
const settleMs: number = 10_000;

/**
 * "Always use secure connections": a page asked for over plain `http:` is tried over `https:`
 * first. Should the secure try fail, the tab says the site offers no secure connection, and the
 * user may carry on over plain `http:` to that site until Orbit quits (or the private window
 * closes). This computer's own addresses (`localhost`, `.local`, IP addresses, single-word hosts on
 * the local network) are left as they are.
 */
export class HttpsUpgrades {
  /** The secure address tried, and the plain one it was tried for. */
  private readonly attempts: Map<string, { readonly plain: string; readonly at: number }> = new Map<
    string,
    { readonly plain: string; readonly at: number }
  >();
  private readonly plainHosts: Set<string> = new Set<string>();

  public constructor(private readonly now: () => number = Date.now) {}

  /**
   * The secure address to try instead of a plain one the tab goes to, if any.
   * @param url The address the tab is going to.
   * @returns Returns the `https:` address, or `undefined` to load it as it is.
   */
  public upgrade(url: string): string | undefined {
    let parsed: URL;
    try {
      parsed = new URL(url);
    } catch {
      return undefined;
    }
    const host: string = parsed.hostname.toLowerCase();
    if (parsed.protocol !== 'http:' || isLocal(host) || this.plainHosts.has(host) || this.justTried(host)) {
      return undefined;
    }
    parsed.protocol = 'https:';
    if (parsed.port === '80') {
      parsed.port = '';
    }
    const secure: string = parsed.toString();
    this.attempts.set(secure, { plain: url, at: this.now() });
    for (const key of [...this.attempts.keys()].slice(0, Math.max(0, this.attempts.size - mostAttempts))) {
      this.attempts.delete(key);
    }
    return secure;
  }

  /**
   * The plain address a failed secure try was for, if it was one.
   * @param url The address that failed to load.
   */
  public failedUpgrade(url: string): string | undefined {
    const attempt: { readonly plain: string } | undefined = this.attempts.get(url);
    this.attempts.delete(url);
    return attempt?.plain;
  }

  /** Lets a site load over plain `http:`, as the user chose, until Orbit quits. */
  public allowPlain(url: string): void {
    try {
      this.plainHosts.add(new URL(url).hostname.toLowerCase());
    } catch {
      // Not an address: nothing to allow.
    }
  }

  // A site whose secure address sent the tab back to its plain one is let through, not looped.
  private justTried(host: string): boolean {
    const now: number = this.now();
    for (const [secure, attempt] of this.attempts) {
      if (now - attempt.at <= settleMs && new URL(secure).hostname === host) {
        return true;
      }
    }
    return false;
  }
}

function isLocal(host: string): boolean {
  const bare: string = host.replace(/^\[|\]$/g, '');
  return (
    isIP(bare) !== 0 ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    !host.includes('.')
  );
}
