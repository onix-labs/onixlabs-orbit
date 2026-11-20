/**
 * How someone answered an invitation.
 */
export enum ResponseStatus {
  /** Not an invitation: the user's own event. */
  None = 'none',
  NeedsAction = 'needs-action',
  Accepted = 'accepted',
  Tentative = 'tentative',
  Declined = 'declined',
}
