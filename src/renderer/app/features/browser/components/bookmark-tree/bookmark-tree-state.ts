import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { BookmarkNode } from '@shared/browser/bookmark-node';

/**
 * What every level of the side panel's bookmark tree shares, and what outlasts the tree being drawn
 * again (after a search, or the section folding away): the open folders, and the bookmark being
 * dragged, which a page's drag events don't say until it is dropped.
 */
@Injectable()
export class BookmarkTreeState {
  public readonly expanded: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  public readonly dragged: WritableSignal<BookmarkNode | undefined> = signal<BookmarkNode | undefined>(undefined);
}
