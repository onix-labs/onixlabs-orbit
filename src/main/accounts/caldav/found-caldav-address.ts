/**
 * Where Orbit found an email address's calendars, and whether the user must confirm it first
 * (DNS named a host outside the email's own domain).
 */
export interface FoundCalDavAddress {
  readonly url: string;
  readonly needsConfirming: boolean;
}
