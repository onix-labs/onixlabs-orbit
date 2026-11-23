import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { Switch } from '@pebble/components/switch/switch';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Ad and tracker blocking: on or off in the browser and in docked apps, and the sites it is off for
 * (turned off from the shield by the address bar), each of which can have it back.
 */
@Component({
  selector: 'app-blocking-settings',
  imports: [Button, Card, Icon, Switch],
  templateUrl: './blocking-settings.html',
  styleUrl: './blocking-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BlockingSettings implements OnInit {
  protected readonly preferences: WritableSignal<BrowserPreferences> =
    signal<BrowserPreferences>(defaultBrowserPreferences);
  protected readonly sites: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>([]);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async setBlocking(isOn: boolean): Promise<void> {
    await this.update({ blockAds: isOn });
  }

  protected async setBlockingInDockedApps(isOn: boolean): Promise<void> {
    await this.update({ blockAdsInDockedApps: isOn });
  }

  protected async allowAgain(host: string): Promise<void> {
    this.sites.set(await this.bridge.browser.removeBlockingException({ host }));
  }

  private async update(change: Partial<BrowserPreferences>): Promise<void> {
    const current: BrowserPreferences = await this.bridge.browser.getPreferences();
    this.preferences.set(await this.bridge.browser.updatePreferences({ ...current, ...change }));
  }

  private async load(): Promise<void> {
    const [preferences, sites] = await Promise.all([
      this.bridge.browser.getPreferences(),
      this.bridge.browser.listBlockingExceptions(),
    ]);
    this.preferences.set(preferences);
    this.sites.set(sites);
  }
}
