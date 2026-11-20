import type { ICloudCheckOutcome } from './icloud-check-outcome';

/**
 * What checking an Apple Account's email and app-specific password found.
 */
export interface CredentialCheckResult {
  readonly outcome: ICloudCheckOutcome;
  /** The account holder's name, when iCloud gave one. */
  readonly displayName?: string | undefined;
  /** For a failure: one line a person can read. Never carries the password. */
  readonly message?: string | undefined;
}
