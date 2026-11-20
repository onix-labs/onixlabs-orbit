import type { ClientHintHeaders } from './client-hint-headers';

const hintNames: ReadonlySet<string> = new Set<string>(['sec-ch-ua', 'sec-ch-ua-mobile', 'sec-ch-ua-platform']);

/**
 * Replaces a request's low-entropy client hints with Orbit's, whatever their letter case. Client
 * hints are only sent over secure connections, so other requests are returned unchanged.
 * @param url The request's address.
 * @param headers The request's headers.
 * @param hints Orbit's client hints.
 * @returns Returns the headers to send.
 */
export function withClientHints(
  url: string,
  headers: Readonly<Record<string, string>>,
  hints: ClientHintHeaders,
): Record<string, string> {
  if (!url.startsWith('https:')) {
    return { ...headers };
  }
  const kept: Record<string, string> = Object.fromEntries(
    Object.entries(headers).filter(([name]: [string, string]): boolean => !hintNames.has(name.toLowerCase())),
  );
  return { ...kept, ...hints };
}
