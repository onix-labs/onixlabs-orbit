/**
 * Why a page could not be shown.
 */
export enum PageErrorKind {
  /** The computer is not connected to the internet. */
  Offline = 'offline',
  /** The site's name could not be found. */
  NotFound = 'not-found',
  /** The site did not answer, or refused the connection. */
  Unreachable = 'unreachable',
  /** The site's certificate could not be trusted. Orbit never lets this be bypassed. */
  Certificate = 'certificate',
  /** The page was blocked, by Orbit or by the network. */
  Blocked = 'blocked',
  /** The page's renderer went away (it crashed, ran out of memory, or the user stopped it). */
  Crashed = 'crashed',
  /**
   * "Always use secure connections" is on and the site offered no secure connection; the user may
   * carry on over plain `http:`. The error's address is the plain one.
   */
  NotSecure = 'not-secure',
  Other = 'other',
}
