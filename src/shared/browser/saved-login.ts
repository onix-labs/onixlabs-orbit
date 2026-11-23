/**
 * A sign-in the browser keeps for a site: never its password, which stays in the main process
 * until the user asks to see it.
 */
export interface SavedLogin {
  readonly id: string;
  /** The exact origin it was saved on, such as `https://accounts.example.com`. */
  readonly origin: string;
  readonly username: string;
  /** When it was last filled in (ms since the epoch), if ever. */
  readonly lastUsedAt?: number | undefined;
}
