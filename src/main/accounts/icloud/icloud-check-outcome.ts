/**
 * How checking an Apple Account's email and app-specific password with iCloud ended.
 */
export enum ICloudCheckOutcome {
  /** iCloud accepted them and said where the calendars are. */
  Accepted = 'accepted',
  /** iCloud refused them: a wrong email, a revoked password, or the Apple Account password itself. */
  Refused = 'refused',
  /** iCloud could not be reached, or answered in a way Orbit could not use; the message says which. */
  Failed = 'failed',
}
