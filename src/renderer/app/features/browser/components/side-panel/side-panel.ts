import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';

import { BookmarkTree } from '../bookmark-tree/bookmark-tree';

/**
 * The browser's side panel, from Neo's side strip: the window's tabs as rows, and the bookmarks as
 * a tree, each in a section that folds away. The browser page lets it be resized.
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
  /** Site icons by host, for the bookmarks. */
  public readonly siteIcons: InputSignal<ReadonlyMap<string, string>> = input<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  public readonly isLocked: InputSignal<boolean> = input<boolean>(false);
  public readonly activate: OutputEmitterRef<TabId> = output<TabId>();
  public readonly closeTab: OutputEmitterRef<TabId> = output<TabId>();
  public readonly openBookmark: OutputEmitterRef<string> = output<string>();

  /** Whether the tabs section is open; the browser keeps it across restarts. */
  public readonly showsTabs: ModelSignal<boolean> = model<boolean>(true);
  /** Whether the bookmarks section is open; the browser keeps it across restarts. */
  public readonly showsBookmarks: ModelSignal<boolean> = model<boolean>(true);
}
