import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  type InputSignalWithTransform,
  output,
  type OutputEmitterRef,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Badge } from '@pebble/components/badge/badge';
import { Icon } from '@pebble/components/icon/icon';
import { Intent } from '@pebble/core/intent';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { PopupAnchor } from '@shared/popups/popup-anchor';

import { anchorOf } from '../../services/anchor-of';

import type { TabMove } from './tab-move';

/**
 * The window's tabs, in the title strip: pinned tabs as icons first, each tab's sound, and a button
 * for a new tab. Tabs are dragged to reorder them, and right-clicked for their menu (drawn over the
 * page by the main process). While the window's tabs are locked they can't be closed or dragged. A
 * chevron at the end lists every tab (also drawn over the page), for when they are too narrow to read.
 */
@Component({
  selector: 'app-tab-strip',
  imports: [Icon, Badge],
  templateUrl: './tab-strip.html',
  styleUrl: './tab-strip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabStrip {
  public readonly tabs: InputSignal<ReadonlyArray<TabState>> = input.required<ReadonlyArray<TabState>>();
  public readonly activeTabId: InputSignal<TabId | undefined> = input<TabId | undefined>(undefined);
  public readonly isPrivate: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly isLocked: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly activate: OutputEmitterRef<TabId> = output<TabId>();
  public readonly closeTab: OutputEmitterRef<TabId> = output<TabId>();
  public readonly newTab: OutputEmitterRef<void> = output();
  public readonly menu: OutputEmitterRef<TabId> = output<TabId>();
  public readonly toggleMute: OutputEmitterRef<TabState> = output<TabState>();
  public readonly move: OutputEmitterRef<TabMove> = output<TabMove>();
  /** The chevron at the end of the strip was pressed: list every tab, from under it. */
  public readonly allTabs: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();

  protected readonly info: Intent = Intent.Info;
  protected readonly dragging: WritableSignal<TabId | undefined> = signal<TabId | undefined>(undefined);
  protected readonly dropIndex: WritableSignal<number | undefined> = signal<number | undefined>(undefined);

  protected onAllTabs(event: MouseEvent): void {
    if (event.currentTarget instanceof Element) {
      this.allTabs.emit(anchorOf(event.currentTarget));
    }
  }

  protected onMenu(event: MouseEvent, tabId: TabId): void {
    event.preventDefault();
    this.menu.emit(tabId);
  }

  protected onAuxClick(event: MouseEvent, tabId: TabId): void {
    // A middle click closes a tab, as in other browsers.
    if (event.button === 1 && !this.isLocked()) {
      event.preventDefault();
      this.closeTab.emit(tabId);
    }
  }

  protected onDragStart(event: DragEvent, tabId: TabId): void {
    if (this.isLocked()) {
      event.preventDefault();
      return;
    }
    event.dataTransfer?.setData('text/plain', tabId);
    if (event.dataTransfer !== null) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragging.set(tabId);
  }

  protected onDragOver(event: DragEvent, index: number): void {
    if (this.dragging() === undefined) {
      return;
    }
    event.preventDefault();
    const target: EventTarget | null = event.currentTarget;
    const isAfter: boolean =
      target instanceof HTMLElement && event.clientX > target.getBoundingClientRect().left + target.offsetWidth / 2;
    this.dropIndex.set(isAfter ? index + 1 : index);
  }

  protected onDrop(event: DragEvent): void {
    event.preventDefault();
    const tabId: TabId | undefined = this.dragging();
    const index: number | undefined = this.dropIndex();
    this.onDragEnd();
    if (tabId === undefined || index === undefined) {
      return;
    }
    const from: number = this.tabs().findIndex((tab: TabState): boolean => tab.id === tabId);
    // Dropping after itself moves nothing; past itself, the gap it leaves shifts the rest up.
    const to: number = from < index ? index - 1 : index;
    if (from !== -1 && to !== from) {
      this.move.emit({ tabId, index: to });
    }
  }

  protected onDragEnd(): void {
    this.dragging.set(undefined);
    this.dropIndex.set(undefined);
  }
}
