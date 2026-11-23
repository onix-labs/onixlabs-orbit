import {
  ChangeDetectionStrategy,
  Component,
  computed,
  type OnInit,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import { Switch } from '@pebble/components/switch/switch';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { CookieSite } from '@shared/browser/cookie-site';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/** Sites listed at once; the filter finds the rest. */
const mostSitesShown: number = 100;

/**
 * Privacy in the browser: blocking other sites' cookies (and the sites they are let through on),
 * always using secure connections, and the sites that keep cookies, each of which can be cleared.
 */
@Component({
  selector: 'app-privacy-settings',
  imports: [Button, Card, Icon, Switch],
  templateUrl: './privacy-settings.html',
  styleUrl: './privacy-settings.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrivacySettings implements OnInit {
  protected readonly preferences: WritableSignal<BrowserPreferences> =
    signal<BrowserPreferences>(defaultBrowserPreferences);
  protected readonly exceptions: WritableSignal<ReadonlyArray<string>> = signal<ReadonlyArray<string>>([]);
  protected readonly sites: WritableSignal<ReadonlyArray<CookieSite>> = signal<ReadonlyArray<CookieSite>>([]);
  protected readonly filter: WritableSignal<string> = signal<string>('');
  protected readonly shownSites: Signal<ReadonlyArray<CookieSite>> = computed<ReadonlyArray<CookieSite>>(
    (): ReadonlyArray<CookieSite> => {
      const words: string = this.filter().trim().toLowerCase();
      return this.sites()
        .filter((each: CookieSite): boolean => words === '' || each.site.includes(words))
        .slice(0, mostSitesShown);
    },
  );
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async setBlockThirdPartyCookies(isOn: boolean): Promise<void> {
    await this.update({ blockThirdPartyCookies: isOn });
  }

  protected async setHttpsFirst(isOn: boolean): Promise<void> {
    await this.update({ httpsFirst: isOn });
  }

  protected async setDeveloperTools(isOn: boolean): Promise<void> {
    await this.update({ developerTools: isOn });
  }

  protected async blockAgain(host: string): Promise<void> {
    this.exceptions.set(await this.bridge.browser.removeCookieException({ host }));
  }

  protected async clearSite(site: string): Promise<void> {
    this.sites.set(await this.bridge.browser.clearCookieSite({ site }));
  }

  protected onFilter(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.filter.set(event.target.value);
    }
  }

  protected describeCount(count: number): string {
    return count === 1 ? '1 cookie' : `${String(count)} cookies`;
  }

  private async update(change: Partial<BrowserPreferences>): Promise<void> {
    const current: BrowserPreferences = await this.bridge.browser.getPreferences();
    this.preferences.set(await this.bridge.browser.updatePreferences({ ...current, ...change }));
  }

  private async load(): Promise<void> {
    const [preferences, exceptions, sites] = await Promise.all([
      this.bridge.browser.getPreferences(),
      this.bridge.browser.listCookieExceptions(),
      this.bridge.browser.listCookieSites(),
    ]);
    this.preferences.set(preferences);
    this.exceptions.set(exceptions);
    this.sites.set(sites);
  }
}
