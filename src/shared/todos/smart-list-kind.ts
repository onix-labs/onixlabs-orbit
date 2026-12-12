/**
 * The lists Orbit works out from every list's to-dos rather than storing.
 */
export enum SmartListKind {
  /** Open to-dos due today or earlier. */
  Today = 'today',
  /** Open to-dos due before today. */
  Overdue = 'overdue',
  /** Open to-dos due after today. */
  Upcoming = 'upcoming',
  /** Open to-dos that are flagged. */
  Flagged = 'flagged',
  /** Done, including to-dos deleted at a linked service, which Orbit keeps. */
  Completed = 'completed',
  /** Every open to-do. */
  All = 'all',
}
