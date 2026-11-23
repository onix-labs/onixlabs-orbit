/** Hosts Microsoft hands out upload-session addresses on. */
const uploadHosts: ReadonlyArray<string> = ['outlook.office.com', 'outlook.office365.com', 'graph.microsoft.com'];

/**
 * Checks an upload session's address before any of a file goes to it: HTTPS, on one of
 * Microsoft's own hosts, with no user name or password in it. The address carries its own
 * permission, so no token is ever sent with it.
 * @param value The address Graph answered with.
 * @returns Returns `true` when the file may be sent there.
 */
export function isGraphUploadUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return url.protocol === 'https:' && url.username === '' && url.password === '' && uploadHosts.includes(url.host);
}
