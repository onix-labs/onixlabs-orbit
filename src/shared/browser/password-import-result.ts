/**
 * What importing a passwords file (from Chrome, Safari, 1Password, Bitwarden) did.
 */
export interface PasswordImportResult {
  /** The user closed the file chooser. */
  readonly isCancelled: boolean;
  readonly imported: number;
  /** Rows without a web address, a username or a password, or not for a web site. */
  readonly skipped: number;
}
