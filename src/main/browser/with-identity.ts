import type { BrowserIdentity } from './identity/browser-identity';
import { withClientHints } from './with-client-hints';

/**
 * Gives a request the identity of the page it is for: its User-Agent header and its client hints
 * (or none, for an identity that sends none). Only headers change, so a form's method and body go
 * out as the page sent them; Neo's way (stop the navigation and load it again) turned form posts
 * into plain page loads.
 * @param url The request's address.
 * @param headers The request's headers.
 * @param identity The identity of the page making the request.
 * @returns Returns the headers to send.
 */
export function withIdentity(
  url: string,
  headers: Readonly<Record<string, string>>,
  identity: BrowserIdentity,
): Record<string, string> {
  const kept: Record<string, string> = Object.fromEntries(
    Object.entries(headers).filter(([name]: [string, string]): boolean => name.toLowerCase() !== 'user-agent'),
  );
  const withAgent: Record<string, string> = { ...kept, 'User-Agent': identity.userAgent };
  if (identity.clientHints !== undefined) {
    return withClientHints(url, withAgent, identity.clientHints);
  }
  return Object.fromEntries(
    Object.entries(withAgent).filter(
      ([name]: [string, string]): boolean => !name.toLowerCase().startsWith('sec-ch-ua'),
    ),
  );
}
