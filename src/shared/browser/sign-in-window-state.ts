/**
 * What the address strip of a sign-in window shows: where the page really is, so a look-alike
 * sign-in page can't hide behind a borderless window.
 */
export interface SignInWindowState {
  readonly url: string;
  /** The site's origin, the part a user should check. */
  readonly origin: string;
  /** Whether the connection is encrypted (https). */
  readonly isSecure: boolean;
  readonly title: string;
  readonly isLoading: boolean;
}
