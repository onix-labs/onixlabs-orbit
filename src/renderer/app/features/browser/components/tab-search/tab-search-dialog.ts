import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Inject,
  type Signal,
  signal,
  type WritableSignal,
} from '@angular/core';
import { DialogShell } from '@pebble/components/dialog-shell/dialog-shell';
import { Icon } from '@pebble/components/icon/icon';
import { findTabs } from '@shared/browser/find-tabs';
import type { TabListing } from '@shared/browser/tab-listing';
import type { WindowTabRequest } from '@shared/browser/window-tab-request';

/**
 * Tab search: finds a tab in any of the user's windows by its title or address, as the user types,
 * and answers with the one chosen (Return, or a click). The arrow keys move through what it found.
 */
@Component({
  selector: 'app-tab-search-dialog',
  imports: [DialogShell, Icon],
  templateUrl: './tab-search-dialog.html',
  styleUrl: './tab-search-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabSearchDialog {
  protected readonly query: WritableSignal<string> = signal<string>('');
  protected readonly selected: WritableSignal<number> = signal<number>(0);
  protected readonly found: Signal<ReadonlyArray<TabListing>>;

  public constructor(
    private readonly dialogRef: DialogRef<WindowTabRequest>,
    @Inject(DIALOG_DATA) tabs: ReadonlyArray<TabListing> | null,
  ) {
    this.found = computed<ReadonlyArray<TabListing>>((): ReadonlyArray<TabListing> =>
      findTabs(tabs ?? [], this.query()),
    );
  }

  protected onInput(event: Event): void {
    if (event.target instanceof HTMLInputElement) {
      this.query.set(event.target.value);
      this.selected.set(0);
    }
  }

  protected onKeydown(event: KeyboardEvent): void {
    const count: number = this.found().length;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (count > 0) {
        this.selected.set((this.selected() + (event.key === 'ArrowDown' ? 1 : -1) + count) % count);
      }
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const tab: TabListing | undefined = this.found()[this.selected()];
      if (tab !== undefined) {
        this.choose(tab);
      }
    }
  }

  protected choose(tab: TabListing): void {
    this.dialogRef.close({ windowId: tab.windowId, tabId: tab.tabId });
  }
}
