/**
 * What is asking whether it has a permission.
 */
export interface PermissionCheckSource {
  readonly isMainFrame: boolean;
  /** The asking document's address; none for a service worker. */
  readonly requestingUrl: string | undefined;
  /** Whether its page is a whole window, as a sign-in window's is, not one shown inside Orbit's. */
  readonly isWindowOfItsOwn: boolean;
}
