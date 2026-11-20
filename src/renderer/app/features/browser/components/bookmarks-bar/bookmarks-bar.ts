import {
  ChangeDetectionStrategy,
  Component,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';

import type { BookmarkOpen } from './bookmark-open';

/**
 * The bookmarks bar under the address bar. A folder opens the bookmarks page, where it can be
 * browsed; a bookmark opens in the tab, or in a new one with Command-click or a middle click.
 */
@Component({
  selector: 'app-bookmarks-bar',
  imports: [Icon],
  templateUrl: './bookmarks-bar.html',
  styleUrl: './bookmarks-bar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookmarksBar {
  public readonly bookmarks: InputSignal<ReadonlyArray<BookmarkNode>> = input.required<ReadonlyArray<BookmarkNode>>();
  public readonly open: OutputEmitterRef<BookmarkOpen> = output<BookmarkOpen>();
  public readonly openFolder: OutputEmitterRef<BookmarkNode> = output<BookmarkNode>();

  protected readonly folder: BookmarkKind = BookmarkKind.Folder;

  protected choose(event: MouseEvent, node: BookmarkNode): void {
    if (node.kind === BookmarkKind.Folder) {
      this.openFolder.emit(node);
      return;
    }
    if (node.url !== undefined) {
      this.open.emit({ url: node.url, inNewTab: event.metaKey || event.ctrlKey || event.button === 1 });
    }
  }
}
