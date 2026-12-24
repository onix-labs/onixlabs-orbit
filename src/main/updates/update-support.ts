/**
 * Whether this copy of Orbit can replace itself with a newer one.
 */
export enum UpdateSupport {
  Supported = 'supported',
  /** It can, but macOS asks for an administrator's password, so only when the user has asked. */
  NeedsPassword = 'needs-password',
  /** Not one of ONIXLabs' signed releases: a development run, a home-made build, or not a Mac. */
  NotARelease = 'not-a-release',
  /** A test version (`1.2.0-beta.1`), which the updater can't compare with a finished one. */
  TestVersion = 'test-version',
  /** Running where it can't be written over, as straight from its disk image. */
  ReadOnly = 'read-only',
}
