/**
 * A field of a to-do that a linked service may also hold. Each is merged on its own when a sync
 * finds both sides changed.
 */
export enum TodoField {
  Title = 'title',
  Notes = 'notes',
  Due = 'due',
  Reminder = 'reminder',
  Repeat = 'repeat',
  Priority = 'priority',
  /**
   * Only whether the priority is high: what a service with a single "important" mark (To Do's star)
   * holds of it. Orbit's medium and low read as not high, so they stay Orbit's.
   */
  HighPriority = 'highPriority',
  Flagged = 'flagged',
  Completed = 'completed',
  Tags = 'tags',
  Steps = 'steps',
}
