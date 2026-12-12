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
  Flagged = 'flagged',
  Completed = 'completed',
  Tags = 'tags',
  Steps = 'steps',
}
