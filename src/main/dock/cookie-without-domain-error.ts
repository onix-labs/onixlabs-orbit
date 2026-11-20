/**
 * A cookie had no domain, so there is no address to set it against.
 */
export class CookieWithoutDomainError extends Error {
  public constructor(name: string) {
    super(`Cookie ${name} has no domain.`);
    this.name = 'CookieWithoutDomainError';
  }
}
