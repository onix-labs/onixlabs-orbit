import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';

import { SitePermissionAnswers } from './site-permission-answers';

/**
 * Answers kept only in memory: a private window's last as long as the window.
 */
export class MemorySitePermissionAnswers extends SitePermissionAnswers {
  protected readonly entries: Map<string, SitePermissionEntry> = new Map<string, SitePermissionEntry>();

  public decisionFor(origin: string, permission: SitePermission): PermissionDecision | undefined {
    return this.entries.get(this.keyOf(origin, permission))?.decision;
  }

  public list(): ReadonlyArray<SitePermissionEntry> {
    return [...this.entries.values()].sort(
      (a: SitePermissionEntry, b: SitePermissionEntry): number =>
        a.origin.localeCompare(b.origin) || a.permission.localeCompare(b.permission),
    );
  }

  public async remember(entry: SitePermissionEntry): Promise<void> {
    this.entries.set(this.keyOf(entry.origin, entry.permission), entry);
    await Promise.resolve();
  }

  public async forget(origin: string, permission: SitePermission): Promise<void> {
    this.entries.delete(this.keyOf(origin, permission));
    await Promise.resolve();
  }

  public async clear(): Promise<void> {
    this.entries.clear();
    await Promise.resolve();
  }

  protected keyOf(origin: string, permission: SitePermission): string {
    return `${origin} ${permission}`;
  }
}
