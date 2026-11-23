/**
 * What a look at a database file found.
 */
export enum DatabaseFileState {
  /** There is no file: a first run. */
  Missing = 'missing',
  Healthy = 'healthy',
  /** SQLite can't read it, or found damage in it. */
  Damaged = 'damaged',
}
