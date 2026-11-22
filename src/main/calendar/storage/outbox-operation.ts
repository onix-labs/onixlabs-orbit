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
}
