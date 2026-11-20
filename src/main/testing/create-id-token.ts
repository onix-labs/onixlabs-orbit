/**
 * Makes an unsigned ID token carrying the given claims, for tests.
 * @param claims The claims.
 * @returns Returns the token.
 */
export function createIdToken(claims: Readonly<Record<string, string>>): string {
  const header: string = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url');
  const payload: string = Buffer.from(JSON.stringify(claims)).toString('base64url');
  return `${header}.${payload}.`;
}
