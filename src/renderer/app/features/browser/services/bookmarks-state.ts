import { Injectable, type OnDestroy, signal, type Signal, type WritableSignal } from '@angular/core';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { SiteIcon } from '@shared/browser/site-icon';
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

function toIconMap(icons: ReadonlyArray<SiteIcon>): ReadonlyMap<string, string> {
  return new Map<string, string>(icons.map((icon: SiteIcon): [string, string] => [icon.host, icon.iconUrl]));
}

/**
 * The bookmark tree, shared by every window and kept up to date as any of them changes it.
 */
@Injectable()
export class BookmarksState implements OnDestroy {
  private readonly current: WritableSignal<Bookmarks> = signal<Bookmarks>(emptyBookmarks);
  private readonly icons: WritableSignal<ReadonlyMap<string, string>> = signal<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  private unsubscribe: Unsubscribe | undefined = undefined;
  private unsubscribeIcons: Unsubscribe | undefined = undefined;

  public readonly bookmarks: Signal<Bookmarks> = this.current.asReadonly();
  /** The kept site icons, by host, for bookmarks to show. */
  public readonly siteIcons: Signal<ReadonlyMap<string, string>> = this.icons.asReadonly();

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.unsubscribe !== undefined) {
      return;
    }
    this.unsubscribe = this.bridge.browser.onBookmarksChanged((bookmarks: Bookmarks): void => {
      this.current.set(bookmarks);
    });
    this.unsubscribeIcons = this.bridge.browser.onSiteIconsChanged((icons: ReadonlyArray<SiteIcon>): void => {
      this.icons.set(toIconMap(icons));
    });
    const [bookmarks, icons]: [Bookmarks, ReadonlyArray<SiteIcon>] = await Promise.all([
      this.bridge.browser.getBookmarks(),
      this.bridge.browser.getSiteIcons(),
    ]);
    this.current.set(bookmarks);
    this.icons.set(toIconMap(icons));
  }

  public ngOnDestroy(): void {
    this.unsubscribe?.();
    this.unsubscribeIcons?.();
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
