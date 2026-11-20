/**
 * Who runs an account the user connects to Orbit.
 */
export enum AccountProvider {
  Microsoft = 'microsoft',
  Google = 'google',
  ICloud = 'icloud',
  /** The pretend account used until a real one is connected, and in tests. */
  Pretend = 'pretend',
}
