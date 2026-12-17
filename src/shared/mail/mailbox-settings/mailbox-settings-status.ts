/**
 * Whether Orbit could read an account's out-of-office reply or rules.
 */
export enum MailboxSettingsStatus {
  Ready = 'ready',
  /** The account signed in before Orbit asked for the permission this needs: reconnect it. */
  NeedsPermission = 'needs-permission',
  /** The account's service has no such settings Orbit can reach (a mail server, iCloud). */
  Unsupported = 'unsupported',
  Failed = 'failed',
}
