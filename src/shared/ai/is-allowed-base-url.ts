const localHosts: ReadonlySet<string> = new Set<string>(['localhost', '127.0.0.1', '[::1]']);

/**
 * Whether Orbit may send a key and the user's data to a base URL. Keys only travel over HTTPS;
 * plain HTTP is allowed only to this computer, for Ollama and other local servers.
 * @param value The base URL the user typed.
 * @returns Returns `true` when it is HTTPS, or HTTP to this computer, with no credentials in it.
 */
export function isAllowedBaseUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.username !== '' || url.password !== '' || url.hostname === '') {
    return false;
  }
  return url.protocol === 'https:' || (url.protocol === 'http:' && localHosts.has(url.hostname));
}
