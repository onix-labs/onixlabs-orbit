import type { SitePermission } from './site-permission';

/**
 * Names one remembered answer: a site and a permission.
 */
export interface SitePermissionKey {
  readonly origin: string;
  readonly permission: SitePermission;
}
