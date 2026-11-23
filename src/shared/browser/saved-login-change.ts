/**
 * A change to a saved sign-in from Settings: its username, and a new password if one was typed.
 */
export interface SavedLoginChange {
  readonly id: string;
  readonly username: string;
  /** The new password; left out, the saved one stays. */
  readonly password?: string | undefined;
}
