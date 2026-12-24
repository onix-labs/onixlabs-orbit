import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  type OnInit,
  PendingTasks,
  resource,
  type ResourceRef,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, type ParamMap, Router } from '@angular/router';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Switch } from '@pebble/components/switch/switch';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { AppInfo } from '@shared/models/app-info';
import { UpdateStage } from '@shared/updates/update-stage';
import type { UpdateStatus } from '@shared/updates/update-status';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { describeUpdateStatus } from './describe-update-status';

/**
 * Settings › General › Updates: which Orbit this is, whether a newer one is out, downloading or
 * ready, "Check for Updates", "Restart to Update", and whether Orbit does it by itself. Orbit ›
 * Check for Updates… comes here with `updates=check`.
 */
@Component({
  selector: 'app-update-settings',
  imports: [Button, Card, Switch],
  templateUrl: './update-settings.html',
  styleUrl: './update-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpdateSettings implements OnInit {
  protected readonly stages: typeof UpdateStage = UpdateStage;
  protected readonly primary: ButtonVariant = ButtonVariant.Primary;
  protected readonly appInfo: ResourceRef<AppInfo | undefined>;
  protected readonly status: WritableSignal<UpdateStatus | undefined> = signal<UpdateStatus | undefined>(undefined);
  protected readonly isRestarting: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly updatesAutomatically: Signal<boolean>;
  protected readonly isBusy: Signal<boolean> = computed<boolean>((): boolean => {
    const stage: UpdateStage | undefined = this.status()?.stage;
    return stage === UpdateStage.Checking || stage === UpdateStage.Downloading;
  });
  protected readonly summary: Signal<string> = computed<string>((): string => {
    const status: UpdateStatus | undefined = this.status();
    return status === undefined ? '' : describeUpdateStatus(status);
  });

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly settings: SettingsState,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
    private readonly pendingTasks: PendingTasks,
  ) {
    this.updatesAutomatically = computed<boolean>((): boolean => settings.settings().updatesAutomatically);
    this.appInfo = resource<AppInfo, undefined>({ loader: async (): Promise<AppInfo> => bridge.app.getInfo() });
  }

  public ngOnInit(): void {
    const unsubscribe: Unsubscribe = this.bridge.updates.onChanged((status: UpdateStatus): void => {
      this.status.set(status);
    });
    this.destroyRef.onDestroy(unsubscribe);
    this.pendingTasks.run(async (): Promise<void> => {
      this.status.set(await this.bridge.updates.getStatus());
      this.listenForRequests();
    });
  }

  protected async check(): Promise<void> {
    this.status.set(await this.bridge.updates.check());
  }

  protected async restart(): Promise<void> {
    this.isRestarting.set(true);
    if (!(await this.bridge.updates.restart())) {
      this.isRestarting.set(false);
    }
  }

  protected async setUpdatesAutomatically(value: boolean): Promise<void> {
    await this.settings.update({ updatesAutomatically: value });
  }

  // The query is cleared at once, so choosing the menu item again asks again.
  private listenForRequests(): void {
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params: ParamMap): void => {
      if (params.get('updates') === 'check') {
        void this.router.navigate([], {
          queryParams: { updates: null },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        void this.check();
      }
    });
  }
}
