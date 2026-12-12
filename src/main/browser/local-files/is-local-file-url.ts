/**
 * Checks that an address is a local file's (`file:`).
 * @param url The address.
 * @returns Returns `true` when it is.
 */
export function isLocalFileUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'file:';
  } catch {
    return false;
  }
}
