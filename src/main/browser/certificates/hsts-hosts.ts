import type { HstsEntry } from './hsts-entry';

/**
 * Top-level domains every browser treats as secure-only (they are on Chromium's preload list as a
 * whole), so a certificate error under them can never be passed.
 */
const secureOnlyDomains: ReadonlySet<string> = new Set<string>([
  'app',
  'bank',
  'boo',
  'chrome',
  'dad',
  'day',
  'dev',
  'esq',
  'foo',
  'gle',
  'google',
  'insurance',
  'meme',
  'mov',
  'new',
  'nexus',
  'page',
  'phd',
  'prof',
  'rsvp',
  'youtube',
  'zip',
]);

/** Longer than any real `max-age`; a longer one is held to this. */
const longestMaxAgeSeconds: number = 2 * 365 * 24 * 60 * 60;

/**
 * The sites that have asked browsers to always use a secure connection with them (HSTS, the
 * `Strict-Transport-Security` header), as Orbit has seen them. Chromium keeps its own list but
 * Electron doesn't say what is on it, so Orbit keeps one too: a certificate error on such a site
 * must never be passed.
 */
export class HstsHosts {
  protected readonly entries: Map<string, HstsEntry> = new Map<string, HstsEntry>();

  public constructor(protected readonly now: () => number = Date.now) {}

  /**
   * Notes a site's `Strict-Transport-Security` header, sent over a secure connection.
   * @param host The site.
   * @param header The header's value.
   * @returns Returns the entry kept, or `undefined` when the header was not understood or ended the
   * site's request (`max-age=0`).
   */
  public seen(host: string, header: string): HstsEntry | undefined {
    const maxAge: RegExpExecArray | null = /(?:^|;)\s*max-age\s*=\s*"?(\d+)"?\s*(?:;|$)/i.exec(header);
    if (maxAge?.[1] === undefined) {
      return undefined;
    }
    const seconds: number = Math.min(Number(maxAge[1]), longestMaxAgeSeconds);
    const key: string = host.toLowerCase();
    if (seconds === 0) {
      this.entries.delete(key);
      return undefined;
    }
    const entry: HstsEntry = {
      host: key,
      includeSubdomains: /(?:^|;)\s*includesubdomains\s*(?:;|$)/i.test(header),
      expiresAt: this.now() + seconds * 1000,
    };
    this.entries.set(key, entry);
    return entry;
  }

  /**
   * Whether a site must only ever be reached over a secure connection: it asked (or a domain above
   * it asked for its subdomains), or it is under a secure-only top-level domain.
   * @param host The site.
   */
  public isSecureOnly(host: string): boolean {
    const labels: ReadonlyArray<string> = host.toLowerCase().replace(/\.$/, '').split('.');
    if (secureOnlyDomains.has(labels.at(-1) ?? '')) {
      return true;
    }
    for (let index: number = 0; index < labels.length; index++) {
      const entry: HstsEntry | undefined = this.entries.get(labels.slice(index).join('.'));
      if (entry !== undefined && entry.expiresAt > this.now() && (index === 0 || entry.includeSubdomains)) {
        return true;
      }
    }
    return false;
  }

  /** Forgets every site, as clearing browsing data does. */
  public async clear(): Promise<void> {
    this.entries.clear();
    await Promise.resolve();
  }
}
