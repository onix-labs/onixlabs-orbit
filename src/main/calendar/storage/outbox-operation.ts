/**
 * A change to send to a calendar's server.
 */
export enum OutboxOperation {
  Create = 'create',
  Update = 'update',
  Delete = 'delete',
  Respond = 'respond',
  /** Ends a series the provider expands before one of its occurrences ("this and following"). */
  EndSeries = 'end-series',
  /** Adds a file to an Outlook event, once the event itself is on the account. */
  AddAttachment = 'add-attachment',
  /** Removes a file from an Outlook event. */
  RemoveAttachment = 'remove-attachment',
}
