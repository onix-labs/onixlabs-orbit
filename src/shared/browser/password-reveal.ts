/**
 * A saved password shown in Settings once the user proved who they are, or why it wasn't.
 */
export interface PasswordReveal {
  readonly password?: string | undefined;
  /** Why it isn't shown, in words for the user. */
  readonly refusal?: string | undefined;
}
