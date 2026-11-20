/**
 * The short form of a web address the address bar shows while the field isn't being edited: the
 * site's host, without a leading `www.` (`https://www.onixlabs.io/Products/DotNet` → `onixlabs.io`).
 * Anything that isn't an http or https address is shown as it is.
 * @param url The address.
 * @returns Returns the short form.
 */
export function shortAddress(url: string): string {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return url;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return url;
  }
  const host: string = parsed.hostname.replace(/^www\./i, '');
  // A port is part of which site it is (a local server), so it stays.
  return parsed.port === '' ? host : `${host}:${parsed.port}`;
}
