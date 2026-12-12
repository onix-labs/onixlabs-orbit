/**
 * Who runs an account the user connects to Orbit.
 */
export enum AccountProvider {
  Microsoft = 'microsoft',
  Google = 'google',
  ICloud = 'icloud',
  /** Any other mail account, read over IMAP and sent over SMTP with its own password. */
  Imap = 'imap',
  /** Any other calendar account (Fastmail, Nextcloud, a work server), over CalDAV with its own password. */
  CalDav = 'caldav',
  /** The pretend account used until a real one is connected, and in tests. */
  Pretend = 'pretend',
}
