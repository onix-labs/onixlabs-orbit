/**
 * What one step of undoing or redoing a change to the calendar does.
 */
export enum CalendarStepKind {
  /** Makes the event afresh (it gets a new id). */
  Create = 'create',
  /** Saves the event as the step's draft. */
  Save = 'save',
  Delete = 'delete',
}
