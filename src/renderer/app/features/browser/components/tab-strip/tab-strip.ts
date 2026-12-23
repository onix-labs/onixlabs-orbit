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
import type { BrowserProfile } from '@shared/browser/profiles/browser-profile';
import { isTabId } from '@shared/browser/is-tab-id';
import { type TabDragOut, tabDragType, type TabDrop } from '@shared/browser/tab-drag';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { PopupAnchor } from '@shared/popups/popup-anchor';

import { anchorOf } from '../../services/anchor-of';

import type { TabMove } from './tab-move';

/** More files at once than anyone means to open in tabs. */
const mostDroppedFiles: number = 20;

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
  /** The window's profile, named once there is more than one. */
  public readonly profile: InputSignal<BrowserProfile | undefined> = input<BrowserProfile | undefined>(undefined);
  public readonly isLocked: InputSignalWithTransform<boolean, unknown> = input<boolean, unknown>(false, {
    transform: booleanAttribute,
  });
  public readonly activate: OutputEmitterRef<TabId> = output<TabId>();
  public readonly closeTab: OutputEmitterRef<TabId> = output<TabId>();
  public readonly newTab: OutputEmitterRef<void> = output();
  public readonly menu: OutputEmitterRef<TabId> = output<TabId>();
  public readonly toggleMute: OutputEmitterRef<TabState> = output<TabState>();
  public readonly move: OutputEmitterRef<TabMove> = output<TabMove>();
  /** A tab began dragging, so another window may take it. */
  public readonly dragStarted: OutputEmitterRef<TabId> = output<TabId>();
  /** A tab from another window was dropped on this strip. */
  public readonly take: OutputEmitterRef<TabDrop> = output<TabDrop>();
  /** One of this strip's tabs was dropped outside every window, at a point on the screen. */
  public readonly dragOut: OutputEmitterRef<TabDragOut> = output<TabDragOut>();
  /** A link (from a page, another app or the desktop) was dropped on the strip: it opens in a new tab. */
  public readonly openDropped: OutputEmitterRef<string> = output<string>();
  /** A file (from the Finder or the desktop) was dropped on the strip. */
  public readonly openFile: OutputEmitterRef<File> = output<File>();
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
    // Another window's strip reads this one; the main process checks the drag started here.
    event.dataTransfer?.setData(tabDragType, tabId);
    if (event.dataTransfer !== null) {
      event.dataTransfer.effectAllowed = 'move';
    }
    this.dragging.set(tabId);
    this.dragStarted.emit(tabId);
  }

  protected onDragOver(event: DragEvent, index: number): void {
    if (this.dragging() === undefined && !isForeignTab(event)) {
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
    this.dragging.set(undefined);
    this.dropIndex.set(undefined);
    if (tabId === undefined) {
      // A tab from another window: it moves here, at the place shown.
      const foreign: string = event.dataTransfer?.getData(tabDragType) ?? '';
      if (isTabId(foreign)) {
        if (!this.isLocked()) {
          this.take.emit({ tabId: foreign, index: index ?? this.tabs().length });
        }
        return;
      }
      // A link: only web addresses open (the main process checks again). It goes first, as a picture
      // dragged from a page carries both its address and a copy of its file.
      const link: string = droppedLink(event);
      if (link !== '') {
        this.openDropped.emit(link);
        return;
      }
      // Files: the main process opens those that are web pages, by where they really are.
      for (const file of [...(event.dataTransfer?.files ?? [])].slice(0, mostDroppedFiles)) {
        this.openFile.emit(file);
      }
      return;
    }
    if (index === undefined) {
      return;
    }
    const from: number = this.tabs().findIndex((tab: TabState): boolean => tab.id === tabId);
    // Dropping after itself moves nothing; past itself, the gap it leaves shifts the rest up.
    const to: number = from < index ? index - 1 : index;
    if (from !== -1 && to !== from) {
      this.move.emit({ tabId, index: to });
    }
  }

  protected onDragEnd(event?: DragEvent): void {
    const tabId: TabId | undefined = this.dragging();
    this.dragging.set(undefined);
    this.dropIndex.set(undefined);
    // Dropped where nothing took it, outside the window: the tab gets a window of its own there.
    if (tabId !== undefined && event?.dataTransfer?.dropEffect === 'none' && isOutsideWindow(event)) {
      this.dragOut.emit({ tabId, x: event.screenX, y: event.screenY });
    }
  }
}

// Another window's tab being dragged over this strip.
function isForeignTab(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes(tabDragType) === true;
}

function isOutsideWindow(event: DragEvent): boolean {
  const view: Window | null = event.view;
  if (view === null) {
    return false;
  }
  return (
    event.screenX < view.screenX ||
    event.screenY < view.screenY ||
    event.screenX > view.screenX + view.outerWidth ||
    event.screenY > view.screenY + view.outerHeight
  );
}

// The first web address a drop carries, from its link list or its text.
function droppedLink(event: DragEvent): string {
  const list: string = event.dataTransfer?.getData('text/uri-list') ?? '';
  const text: string = event.dataTransfer?.getData('text/plain') ?? '';
  const candidates: ReadonlyArray<string> = [
    ...list.split(/\r?\n/).filter((line: string): boolean => !line.startsWith('#')),
    text,
  ];
  for (const candidate of candidates) {
    const trimmed: string = candidate.trim();
    if (/^https?:\/\/\S+$/i.test(trimmed) && trimmed.length <= 8192) {
      return trimmed;
    }
  }
  return '';
}
