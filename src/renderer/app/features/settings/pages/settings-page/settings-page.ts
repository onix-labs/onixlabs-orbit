import { ChangeDetectionStrategy, Component, resource, type ResourceRef, type Signal } from '@angular/core';
import { Card } from '@pebble/components/card/card';
import type { SegmentedOption } from '@pebble/components/segmented-control/segmented-option';
import { SegmentedControl } from '@pebble/components/segmented-control/segmented-control';
import type { AppInfo } from '@shared/models/app-info';
import type { ColorScheme } from '@shared/models/color-scheme';
import { isColorScheme } from '@shared/models/is-color-scheme';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { SettingsState } from '../../../../core/settings/settings-state';
import { AccountsSettings } from '../../components/accounts-settings/accounts-settings';
import { colorSchemeOptions } from './color-scheme-options';

/**
 * The app-wide settings.
 */
@Component({
  selector: 'app-settings-page',
  imports: [Card, SegmentedControl, AccountsSettings],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  protected readonly colorSchemeOptions: ReadonlyArray<SegmentedOption> = colorSchemeOptions;
  protected readonly colorScheme: Signal<ColorScheme>;
  protected readonly appInfo: ResourceRef<AppInfo | undefined>;

  public constructor(
    private readonly settings: SettingsState,
    bridge: OrbitBridge,
  ) {
    this.colorScheme = settings.colorScheme;
    this.appInfo = resource<AppInfo, undefined>({ loader: async (): Promise<AppInfo> => bridge.app.getInfo() });
  }

  protected async chooseColorScheme(value: string): Promise<void> {
    if (isColorScheme(value)) {
      await this.settings.update({ colorScheme: value });
    }
  }
}
