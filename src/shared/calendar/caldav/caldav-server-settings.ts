/**
 * Where a calendar account's CalDAV server is, and where its password may go (never the password,
 * which is in the keychain).
 */
export interface CalDavServerSettings {
  /** Where discovery starts: the address the user gave, or the one found from their email. */
  readonly url: string;
  /** The name the account signs in with. */
  readonly username: string;
  /** The user insisted on a server without encryption (`http:`), having been warned. */
  readonly allowsUnencrypted: boolean;
  /** Other origins the server sent Orbit on to, which the user confirmed may have the password. */
  readonly trustedOrigins: ReadonlyArray<string>;
}
