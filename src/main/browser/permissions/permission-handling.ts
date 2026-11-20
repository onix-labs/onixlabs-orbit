import type { SitePermission } from '@shared/browser/site-permission';

import type { PermissionHandlingKind } from './permission-handling-kind';

/**
 * How Orbit answers one of Chromium's permission requests.
 */
export interface PermissionHandling {
  readonly kind: PermissionHandlingKind;
  /** What the user is asked for, when the kind is `Ask`. */
  readonly permissions: ReadonlyArray<SitePermission>;
}
