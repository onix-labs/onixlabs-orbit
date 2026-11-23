import type { MailUnsubscribe } from './mail-unsubscribe';

/** Longer than this, an address is not one a newsletter sends. */
const longest: number = 2048;

// Only a web page over HTTPS, at a name rather than a bare address, and with no user name or
// password in it; anything else in the header (javascript:, http:, file:, data:) is ignored.
function safeWeb(candidate: string): string | undefined {
  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return undefined;
  }
  const isAddress: boolean = /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname) || url.hostname.startsWith('[');
  const isLocal: boolean = url.hostname === 'localhost' || url.hostname.endsWith('.localhost');
  if (url.protocol !== 'https:' || url.username !== '' || url.password !== '' || isAddress || isLocal) {
    return undefined;
  }
  return url.toString();
}

function safeMailto(candidate: string): string | undefined {
  return /^mailto:[^\s<>"]+@[^\s<>"]+$/i.test(candidate) ? candidate : undefined;
}

/**
 * Reads a newsletter's `List-Unsubscribe` header: the `<…>` addresses in it, keeping one HTTPS page
 * and one `mailto:` address that look sound. One-click (RFC 8058) needs the page and the
 * `List-Unsubscribe-Post: List-Unsubscribe=One-Click` header both.
 * @param list The `List-Unsubscribe` header, or empty.
 * @param post The `List-Unsubscribe-Post` header, or empty.
 * @returns Returns how to unsubscribe, or `undefined` when the header offers nothing usable.
 */
export function parseListUnsubscribe(list: string, post: string): MailUnsubscribe | undefined {
  const candidates: ReadonlyArray<string> = Array.from(
    list.matchAll(/<([^<>]*)>/g),
    (match: RegExpMatchArray): string => (match[1] ?? '').trim(),
  ).filter((candidate: string): boolean => candidate !== '' && candidate.length <= longest);
  const web: string | undefined = candidates.map(safeWeb).find((url: string | undefined): boolean => url !== undefined);
  const mailto: string | undefined = candidates
    .map(safeMailto)
    .find((address: string | undefined): boolean => address !== undefined);
  if (web === undefined && mailto === undefined) {
    return undefined;
  }
  return {
    ...(web === undefined ? {} : { web }),
    ...(mailto === undefined ? {} : { mailto }),
    isOneClick: web !== undefined && /^\s*List-Unsubscribe=One-Click\s*$/i.test(post),
  };
}
