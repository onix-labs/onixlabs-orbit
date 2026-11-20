import type { ClientHintHeaders } from '../browser/client-hint-headers';
import { withClientHints } from '../browser/with-client-hints';

/**
 * Gives a docked app's request the client hints that match its User-Agent, or takes them all
 * away when its identity sends none.
 * @param url The request's address.
 * @param headers The request's headers.
 * @param hints The app's client hints, or `undefined` for none.
 * @returns Returns the headers to send.
 */
export function withDockClientHints(
  url: string,
  headers: Readonly<Record<string, string>>,
  hints: ClientHintHeaders | undefined,
): Record<string, string> {
  if (hints !== undefined) {
    return withClientHints(url, headers, hints);
  }
  return Object.fromEntries(
    Object.entries(headers).filter(([name]: [string, string]): boolean => !name.toLowerCase().startsWith('sec-ch-ua')),
  );
}
