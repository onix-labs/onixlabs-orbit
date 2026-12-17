/**
 * What one step of undoing or redoing a change to the calendar does.
 */
export enum CalendarStepKind {
  /** Makes the event afresh (it gets a new id). */
  Create = 'create',
  /** Saves the event as the step's draft. */
  Save = 'save',
  Delete = 'delete',
  /** Puts a kept series back exactly as it was, removing the event the change made. */
  Restore = 'restore',
  /** Nothing can be done: the change can't be taken back, for the step's reason. */
  Refuse = 'refuse',
}
