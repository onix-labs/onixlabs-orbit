import { ChangeDetectionStrategy, Component, type OnInit, type Signal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Icon } from '@pebble/components/icon/icon';
import { Select } from '@pebble/components/select/select';
import type { SelectOption } from '@pebble/components/select/select-option';
import { describeSitePermission } from '@shared/browser/describe-site-permission';
import { PermissionDecision } from '@shared/browser/permission-decision';
import type { SitePermission } from '@shared/browser/site-permission';
import type { SitePermissionEntry } from '@shared/browser/site-permission-entry';
import { enumMemberOf } from '@shared/models/enum-member-of';

import { SitePermissionsState } from '../../services/site-permissions-state';

/**
 * Orbit's site permissions page: what each site was allowed or refused, to change or forget, so the
 * site asks again.
 */
@Component({
  selector: 'app-permissions-page',
  imports: [Button, EmptyState, Icon, Select],
  templateUrl: './permissions-page.html',
  styleUrl: './permissions-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PermissionsPage implements OnInit {
  protected readonly entries: Signal<ReadonlyArray<SitePermissionEntry>>;
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;
  protected readonly decisions: ReadonlyArray<SelectOption> = [
    { value: PermissionDecision.Allow, label: 'Allowed' },
    { value: PermissionDecision.Block, label: 'Blocked' },
  ];

  public constructor(private readonly state: SitePermissionsState) {
    this.entries = state.entries;
  }

  public ngOnInit(): void {
    void this.state.load();
  }

  protected describe(permission: SitePermission): string {
    return describeSitePermission(permission);
  }

  protected async change(entry: SitePermissionEntry, value: string): Promise<void> {
    const decision: PermissionDecision | undefined = enumMemberOf(Object.values(PermissionDecision), value);
    if (decision !== undefined) {
      await this.state.set(entry.origin, entry.permission, decision);
    }
  }

  protected async forget(entry: SitePermissionEntry): Promise<void> {
    await this.state.forget(entry.origin, entry.permission);
  }
}
