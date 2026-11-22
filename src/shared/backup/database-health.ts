/**
 * What the last check of the database found.
 */
export enum DatabaseHealth {
  /** Not checked yet since Orbit started. */
  Unchecked = 'unchecked',
  Healthy = 'healthy',
  /** SQLite found damage. Orbit stops backing up, so a damaged copy never pushes out a good one. */
  Damaged = 'damaged',
}
