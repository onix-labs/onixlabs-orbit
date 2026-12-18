/**
 * Whether two addresses are the same page, as far as a person would say: the same scheme, host,
 * path and query, ignoring a `#section` and a path's trailing slash, and the case of the host.
 * @param first One address.
 * @param second The other.
 * @returns Returns true when both name the same page.
 */
export function isSamePage(first: string, second: string): boolean {
  const a: string | undefined = pageOf(first);
  return a !== undefined && a === pageOf(second);
}

function pageOf(address: string): string | undefined {
  if (!URL.canParse(address)) {
    return undefined;
  }
  const url: URL = new URL(address);
  const path: string = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : '';
  return `${url.protocol}//${url.host.toLowerCase()}${path}${url.search}`;
}
