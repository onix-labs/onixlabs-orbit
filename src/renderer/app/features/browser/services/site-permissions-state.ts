import { Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

/**
 * The remembered answers to sites' permission requests, for the site permissions page.
 */
@Injectable()
export class SitePermissionsState {
  private readonly current: WritableSignal<ReadonlyArray<SitePermissionEntry>> = signal<
    ReadonlyArray<SitePermissionEntry>
  >([]);

  public readonly entries: Signal<ReadonlyArray<SitePermissionEntry>> = this.current.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async load(): Promise<void> {
    this.current.set(await this.bridge.browser.listSitePermissions());
  }

  public async set(origin: string, permission: SitePermission, decision: PermissionDecision): Promise<void> {
    this.current.set(await this.bridge.browser.setSitePermission({ origin, permission, decision }));
  }

  public async forget(origin: string, permission: SitePermission): Promise<void> {
    this.current.set(await this.bridge.browser.removeSitePermission({ origin, permission }));
  }
}
