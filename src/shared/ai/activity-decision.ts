/**
 * How the decision to run an action was made.
 */
export enum ActivityDecision {
  /** The user's rules allow it without asking. */
  AllowedByPolicy = 'allowed-by-policy',
  ApprovedOnce = 'approved-once',
  ApprovedForConversation = 'approved-for-conversation',
  Denied = 'denied',
  TimedOut = 'timed-out',
  /** The user's rules never allow it. */
  Blocked = 'blocked',
  /** The run was stopped while it waited. */
  Stopped = 'stopped',
  /** The action does not exist, or its input was not valid. */
  Refused = 'refused',
}
