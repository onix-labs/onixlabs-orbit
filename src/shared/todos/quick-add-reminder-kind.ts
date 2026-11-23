/**
 * The kinds of "remind me" phrase quick add understands.
 */
export enum QuickAddReminderKind {
  /** "remind me at 4", "remind me at 9:30am". */
  At = 'at',
  /** "remind me 1 hour before", "remind me 15 minutes before". */
  Before = 'before',
  /** "remind me in 2 hours". */
  In = 'in',
  /** "no reminder". */
  None = 'none',
}
