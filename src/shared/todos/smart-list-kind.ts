/**
 * The lists Orbit works out from every list's to-dos rather than storing.
 */
export enum SmartListKind {
  /** Open, started to-dos due today or earlier. */
  Today = 'today',
  /** Open, started to-dos due before today. */
  Overdue = 'overdue',
  /** Open to-dos due tomorrow that have started by then. */
  Tomorrow = 'tomorrow',
  /** Open, started to-dos due after today. */
  Upcoming = 'upcoming',
  /** Open to-dos that are flagged. */
  Flagged = 'flagged',
  /** Done, including to-dos deleted at a linked service, which Orbit keeps. */
  Completed = 'completed',
  /** Open to-dos in none of the dated lists: no due day, or not started yet. */
  Anytime = 'anytime',
  /** Every open to-do. */
  All = 'all',
}
