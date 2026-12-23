import type { HstsHostStore } from '../certificates/hsts-host-store';
import type { CookiePolicy } from '../cookies/cookie-policy';
import type { HttpsUpgrades } from '../https-first/https-upgrades';
import type { PermissionGate } from '../permissions/permission-gate';

/**
 * What a browser session goes by: its profile's, or a private window's own.
 */
export interface SessionRules {
  /** What answers its permission requests. */
  readonly gate: PermissionGate;
  readonly upgrades: HttpsUpgrades;
  /**
   * Where the sites asking for secure connections only are kept; private windows' sessions keep
   * nothing.
   */
  readonly hsts: HstsHostStore | undefined;
  readonly cookies: CookiePolicy;
  /** Whether the user turned ad and tracker blocking off for a site (by host). */
  readonly isAllowedSite: (host: string) => boolean;
}
