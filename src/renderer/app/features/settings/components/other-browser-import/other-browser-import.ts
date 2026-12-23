import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type OnInit,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Button } from '@pebble/components/button/button';
import { ButtonSize } from '@pebble/components/button/button-size';
import { Card } from '@pebble/components/card/card';
import { Icon } from '@pebble/components/icon/icon';
import type { OtherBrowserImportResult, OtherBrowserProfile } from '@shared/browser/other-browser-profile';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';

/**
 * Settings › Browser › Import from another browser: the other browsers' profiles on this computer,
 * each importing its bookmarks and history (as chosen), with Safari's way round and where passwords
 * and cookies stand.
 */
@Component({
  selector: 'app-other-browser-import',
  imports: [Button, Card, Icon],
  templateUrl: './other-browser-import.html',
  styleUrl: './other-browser-import.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtherBrowserImport implements OnInit {
  /** Says only what someone new needs, and offers no choices when there is nothing to import. */
  public readonly isBrief: InputSignal<boolean> = input<boolean>(false);

  protected readonly profiles: WritableSignal<ReadonlyArray<OtherBrowserProfile>> = signal<
    ReadonlyArray<OtherBrowserProfile>
  >([]);
  protected readonly withBookmarks: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly withHistory: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly busyId: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly result: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly small: ButtonSize = ButtonSize.Small;

  public constructor(private readonly bridge: OrbitBridge) {}

  public ngOnInit(): void {
    void this.load();
  }

  protected onBookmarks(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.withBookmarks.set(event.target.checked);
    }
  }

  protected onHistory(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.withHistory.set(event.target.checked);
    }
  }

  protected async importFrom(profile: OtherBrowserProfile): Promise<void> {
    this.busyId.set(profile.id);
    try {
      const done: OtherBrowserImportResult = await this.bridge.browser.importOtherBrowser({
        id: profile.id,
        bookmarks: this.withBookmarks(),
        history: this.withHistory(),
      });
      const skipped: string = done.skippedBookmarks === 0 ? '' : ` (${String(done.skippedBookmarks)} you had already)`;
      this.result.set(
        `Imported ${plural(done.bookmarks, 'bookmark')}${skipped} and ${plural(done.visits, 'visit')} from ` +
          `${profile.browser}.${done.note === undefined ? '' : ` ${done.note}`}` +
          (done.problem === undefined ? '' : ` ${done.problem}`),
      );
    } finally {
      this.busyId.set(undefined);
    }
  }

  private async load(): Promise<void> {
    this.profiles.set(await this.bridge.browser.listOtherBrowsers());
  }
}

function plural(count: number, noun: string): string {
  return `${String(count)} ${noun}${count === 1 ? '' : 's'}`;
}
