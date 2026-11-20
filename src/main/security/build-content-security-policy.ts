/**
 * Builds the content security policy for Orbit's own pages. Angular writes inline styles for
 * component encapsulation, which is the only reason `style-src` allows `'unsafe-inline'`. Images
 * allow `https:` for site icons shown in the tab strip.
 * @param extraConnectSources Origins the page may also connect to, such as the dev server's socket.
 * @returns Returns the policy, ready for a header.
 */
export function buildContentSecurityPolicy(extraConnectSources: ReadonlyArray<string>): string {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: https:",
    "font-src 'self'",
    `connect-src ${["'self'", ...extraConnectSources].join(' ')}`,
    "object-src 'none'",
    "base-uri 'self'",
    "frame-src 'none'",
    "form-action 'none'",
  ].join('; ');
}
