import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';

/**
 * The remembered answers to sites' permission requests. Reads are synchronous because Chromium
 * checks permissions synchronously; writes go to storage in the background.
 */
export abstract class SitePermissionAnswers {
  public abstract decisionFor(origin: string, permission: SitePermission): PermissionDecision | undefined;

  public abstract list(): ReadonlyArray<SitePermissionEntry>;

  public abstract remember(entry: SitePermissionEntry): Promise<void>;

  public abstract forget(origin: string, permission: SitePermission): Promise<void>;

  public abstract clear(): Promise<void>;
}
