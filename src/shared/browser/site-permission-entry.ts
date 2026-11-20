import type { PermissionDecision } from './permission-decision';
import type { SitePermission } from './site-permission';

/**
 * One remembered answer: a site, what it asked for, and what the user said.
 */
export interface SitePermissionEntry {
  /** The site's origin, such as `https://meet.google.com`. */
  readonly origin: string;
  readonly permission: SitePermission;
  readonly decision: PermissionDecision;
}
