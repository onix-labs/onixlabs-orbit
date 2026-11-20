import { Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';

const emptyBookmarks: Bookmarks = {
  bar: { id: BookmarkFolderId.Bar, kind: BookmarkKind.Folder, title: 'Bookmarks Bar', url: undefined, children: [] },
  other: {
    id: BookmarkFolderId.Other,
    kind: BookmarkKind.Folder,
    title: 'Other Bookmarks',
    url: undefined,
    children: [],
  },
};

/**
 * The bookmark tree, shared by every window and kept up to date as any of them changes it.
 */
@Injectable()
export class BookmarksState implements OnDestroy {
  private readonly current: WritableSignal<Bookmarks> = signal<Bookmarks>(emptyBookmarks);
  private unsubscribe: Unsubscribe | undefined = undefined;

  public readonly bookmarks: Signal<Bookmarks> = this.current.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.unsubscribe !== undefined) {
      return;
    }
    this.unsubscribe = this.bridge.browser.onBookmarksChanged((bookmarks: Bookmarks): void => {
      this.current.set(bookmarks);
    });
    this.current.set(await this.bridge.browser.getBookmarks());
  }

  public ngOnDestroy(): void {
    this.unsubscribe?.();
  }

  public async addFolder(parentId: string, title: string): Promise<void> {
    this.current.set(await this.bridge.browser.addBookmarkFolder({ parentId, title }));
  }

  public async rename(id: string, title: string, url?: string): Promise<void> {
    this.current.set(await this.bridge.browser.updateBookmark(url === undefined ? { id, title } : { id, title, url }));
  }

  public async move(id: string, parentId: string, index: number): Promise<void> {
    this.current.set(await this.bridge.browser.moveBookmark({ id, parentId, index }));
  }

  public async remove(id: string): Promise<void> {
    this.current.set(await this.bridge.browser.removeBookmark({ id }));
  }

  public async import(): Promise<number> {
    return this.bridge.browser.importBookmarks();
  }

  public async export(): Promise<boolean> {
    return this.bridge.browser.exportBookmarks();
  }
}
