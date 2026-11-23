import { getDomain } from 'tldts-experimental';

/**
 * The site an address belongs to, as cookies see it: its registrable domain (`news.bbc.co.uk` is
 * `bbc.co.uk`), or its host when it has none (an IP address, `localhost`).
 * @param url The address.
 * @returns Returns the site, or `undefined` when the address isn't a web address.
 */
export function siteOf(url: string): string | undefined {
  let host: string;
  try {
    const parsed: URL = new URL(url);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return undefined;
    }
    host = parsed.hostname.toLowerCase();
  } catch {
    return undefined;
  }
  // Private suffixes count (each `*.github.io` is its own site), as browsers count them.
  return getDomain(host, { allowPrivateDomains: true }) ?? host;
}
