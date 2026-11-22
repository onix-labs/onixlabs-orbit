/**
 * What the user chose when Orbit found its database damaged at start.
 */
export enum RecoveryAnswer {
  /** Put the newest good backup in its place. */
  Restore = 'restore',
  /** Start with empty data; offered only when there is no backup. */
  StartFresh = 'start-fresh',
  Quit = 'quit',
}
