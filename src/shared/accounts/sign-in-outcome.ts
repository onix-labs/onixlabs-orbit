/**
 * How an attempt to sign in to an account ended.
 */
export enum SignInOutcome {
  /** A new account was connected. */
  Added = 'added',
  /** An account that was already connected was signed in again. */
  Reconnected = 'reconnected',
  /** The user cancelled, or took too long to finish in the browser. */
  Cancelled = 'cancelled',
  /** The provider's app registration (client id) has not been entered in Settings yet. */
  NotConfigured = 'not-configured',
  /** Signing in was refused or failed; the message says why. */
  Failed = 'failed',
}
