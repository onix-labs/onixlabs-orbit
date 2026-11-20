import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  signal,
  type WritableSignal,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import { BookmarkTree } from '../bookmark-tree/bookmark-tree';

/**
 * The browser's side panel, from Neo's side strip: the window's tabs as rows, and the bookmarks as
 * a tree, each in a section that folds away.
 */
@Component({
  selector: 'app-side-panel',
  imports: [Icon, BookmarkTree],
  templateUrl: './side-panel.html',
  styleUrl: './side-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidePanel {
  public readonly tabs: InputSignal<ReadonlyArray<TabState>> = input.required<ReadonlyArray<TabState>>();
  public readonly activeTabId: InputSignal<TabId | undefined> = input<TabId | undefined>(undefined);
  public readonly bookmarks: InputSignal<Bookmarks> = input.required<Bookmarks>();
  public readonly isLocked: InputSignal<boolean> = input<boolean>(false);
  public readonly activate: OutputEmitterRef<TabId> = output<TabId>();
  public readonly closeTab: OutputEmitterRef<TabId> = output<TabId>();
  public readonly openBookmark: OutputEmitterRef<string> = output<string>();

  protected readonly showsTabs: WritableSignal<boolean> = signal<boolean>(true);
  protected readonly showsBookmarks: WritableSignal<boolean> = signal<boolean>(true);
}
