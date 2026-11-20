/**
 * A change to send to a calendar's server.
 */
export enum OutboxOperation {
  Create = 'create',
  Update = 'update',
  Delete = 'delete',
  Respond = 'respond',
}
