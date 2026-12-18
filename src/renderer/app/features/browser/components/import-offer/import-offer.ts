import { ChangeDetectionStrategy, Component, type OnInit, signal, type WritableSignal } from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonVariant } from '@pebble/components/button/button-variant';
import { Icon } from '@pebble/components/icon/icon';
import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import type { OtherBrowserImportResult, OtherBrowserProfile } from '@shared/browser/other-browser-profile';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/** The most profiles offered on the new tab page; Settings lists them all. */
const mostOffered: number = 3;

/**
 * The new tab page's one-time offer, when another browser is on this computer: bring its
 * bookmarks and history into Orbit. Shown until the user imports or says Not Now; Settings ›
 * Browser can import at any time.
 */
@Component({
  selector: 'app-import-offer',
  imports: [Button, Icon],
  templateUrl: './import-offer.html',
  styleUrl: './import-offer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportOffer implements OnInit {
  protected readonly profiles: WritableSignal<ReadonlyArray<OtherBrowserProfile>> = signal<
    ReadonlyArray<OtherBrowserProfile>
  >([]);
  protected readonly result: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly isBusy: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly ghost: ButtonVariant = ButtonVariant.Ghost;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected async importFrom(profile: OtherBrowserProfile): Promise<void> {
    this.isBusy.set(true);
    try {
      const done: OtherBrowserImportResult = await this.bridge.browser.importOtherBrowser({
        id: profile.id,
        bookmarks: true,
        history: true,
      });
      this.result.set(
        `Imported ${plural(done.bookmarks, 'bookmark')} and ${plural(done.visits, 'visit')} from ${profile.browser}.` +
          (done.note === undefined ? '' : ` ${done.note}`) +
          (done.problem === undefined ? '' : ` ${done.problem}`),
      );
      await this.markOffered();
    } finally {
      this.isBusy.set(false);
    }
  }

  protected async notNow(): Promise<void> {
    this.profiles.set([]);
    await this.markOffered();
  }

  protected labelOf(profile: OtherBrowserProfile): string {
    return profile.profile === profile.browser ? profile.browser : `${profile.browser} (${profile.profile})`;
  }

  private async markOffered(): Promise<void> {
    const preferences: BrowserPreferences = await this.bridge.browser.getPreferences();
    await this.bridge.browser.updatePreferences({ ...preferences, importOffered: true });
  }

  private async load(): Promise<void> {
    if ((await this.bridge.browser.getPreferences()).importOffered) {
      return;
    }
    const found: ReadonlyArray<OtherBrowserProfile> = await this.bridge.browser.listOtherBrowsers();
    this.profiles.set(found.filter((profile: OtherBrowserProfile): boolean => profile.canImport).slice(0, mostOffered));
  }
}

function plural(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}
