/**
 * How asking an account for its category list went.
 */
export enum CategoryListOutcome {
  /** The account sent its list. */
  Listed = 'listed',
  /** The account signed in before Orbit asked for the permission the list needs, so it wasn't asked. */
  NotGranted = 'not-granted',
  /** The service refused (HTTP 403), as an organisation's policy may, though the permission was granted. */
  Refused = 'refused',
}
