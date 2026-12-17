/**
 * How a change to an account's out-of-office reply or rules went.
 */
export enum MailboxSettingsOutcome {
  Saved = 'saved',
  /** The account signed in before Orbit asked for the permission this needs: reconnect it. */
  NeedsPermission = 'needs-permission',
  /** The service, or Orbit, refused what was asked, and says why. */
  Refused = 'refused',
  Failed = 'failed',
}
