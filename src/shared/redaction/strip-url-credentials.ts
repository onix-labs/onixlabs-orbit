// Ported from Studio's src/shared/api/redaction.ts.

const urlCredentials: RegExp = /([a-z][a-z0-9+.-]*:\/\/)[^@/\s]+@/gi;

/**
 * Removes the credentials from a URL, leaving the rest as it was: `https://user:token@host/path`
 * becomes `https://host/path`. Text without credentials is returned unchanged.
 * @param url The URL.
 * @returns Returns the URL without its credentials.
 */
export function stripUrlCredentials(url: string): string {
  return url.replace(urlCredentials, '$1');
}
