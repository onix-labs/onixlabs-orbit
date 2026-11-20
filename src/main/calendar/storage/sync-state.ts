/**
 * Whether a cached event matches the server.
 */
export enum SyncState {
  /** As the server last sent it (or a local calendar's event, which has no server). */
  Synced = 'synced',
  /** Changed in Orbit; the change is in the outbox. */
  Pending = 'pending',
}
