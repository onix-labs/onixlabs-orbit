import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  model,
  type ModelSignal,
  output,
  type OutputEmitterRef,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { type FormControl, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Icon } from '@pebble/components/icon/icon';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import type { TabId } from '@shared/browser/tab-id';
import type { TabState } from '@shared/browser/tab-state';
import type { PopupAnchor } from '@shared/popups/popup-anchor';

import { AutoFocus } from '../../../../shared/ui/auto-focus/auto-focus';
import type { BookmarkAction } from '../bookmark-tree/bookmark-action';
import { BookmarkActionKind } from '../bookmark-tree/bookmark-action-kind';
import { BookmarkTreeState } from '../bookmark-tree/bookmark-tree-state';
import { BookmarkTree } from '../bookmark-tree/bookmark-tree';
import { findBookmarks } from './find-bookmarks';

/**
 * The browser's side panel, from Neo's side strip: a search over both, the window's tabs as rows,
 * and the bookmarks as a tree that can be edited in place, each in a section that folds away. The
 * bookmarks are one list: the root's children are the top of the tree, with no folder round them.
 * The browser page lets it be resized.
 */
@Component({
  selector: 'app-side-panel',
  imports: [AutoFocus, BookmarkTree, Icon, ReactiveFormsModule],
  templateUrl: './side-panel.html',
  styleUrl: './side-panel.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  // The open folders and the drag in progress, shared by every level of this panel's bookmark tree.
  providers: [BookmarkTreeState],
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
  public readonly bookmarkAction: OutputEmitterRef<BookmarkAction> = output<BookmarkAction>();
  /** Bookmark the page showing, with the editor opening by this point. */
  public readonly bookmarkPage: OutputEmitterRef<PopupAnchor> = output<PopupAnchor>();

  /** Whether the tabs section is open; the browser keeps it across restarts. */
  public readonly showsTabs: ModelSignal<boolean> = model<boolean>(true);
  /** Whether the bookmarks section is open; the browser keeps it across restarts. */
  public readonly showsBookmarks: ModelSignal<boolean> = model<boolean>(true);

  protected readonly query: FormControl<string>;
  /** While searching, both sections show what matches, whether folded or not. */
  protected readonly isSearching: Signal<boolean>;
  protected readonly visibleTabs: Signal<ReadonlyArray<TabState>>;
  protected readonly bookmarkMatches: Signal<ReadonlyArray<BookmarkNode>>;
  /** Whether a new folder at the top of the list is being named. */
  protected readonly isNamingFolder: WritableSignal<boolean> = signal<boolean>(false);
  protected readonly newFolderName: FormControl<string>;

  public constructor(formBuilder: NonNullableFormBuilder) {
    this.query = formBuilder.control<string>('');
    this.newFolderName = formBuilder.control<string>('');
    const typed: Signal<string> = toSignal(this.query.valueChanges, { initialValue: '' });
    const words: Signal<string> = computed<string>((): string => typed().trim().toLowerCase());
    this.isSearching = computed<boolean>((): boolean => words() !== '');
    this.visibleTabs = computed<ReadonlyArray<TabState>>((): ReadonlyArray<TabState> => {
      const query: string = words();
      return query === ''
        ? this.tabs()
        : this.tabs().filter(
            (tab: TabState): boolean =>
              tab.title.toLowerCase().includes(query) || tab.url.toLowerCase().includes(query),
          );
    });
    this.bookmarkMatches = computed<ReadonlyArray<BookmarkNode>>((): ReadonlyArray<BookmarkNode> =>
      words() === '' ? [] : findBookmarks(this.bookmarks(), words()),
    );
  }

  protected clearSearch(): void {
    this.query.setValue('');
  }

  protected startNewFolder(): void {
    this.showsBookmarks.set(true);
    this.newFolderName.setValue('');
    this.isNamingFolder.set(true);
  }

  /** Return, or focus leaving the field, makes the folder at the end of the list; no name, none. */
  protected saveNewFolder(event: Event): void {
    event.preventDefault();
    if (!this.isNamingFolder()) {
      return;
    }
    this.isNamingFolder.set(false);
    const title: string = this.newFolderName.value.trim();
    if (title !== '') {
      this.bookmarkAction.emit({ kind: BookmarkActionKind.AddFolder, parentId: this.bookmarks().root.id, title });
    }
  }

  protected cancelNewFolder(): void {
    this.isNamingFolder.set(false);
  }

  protected addBookmark(event: MouseEvent): void {
    const button: EventTarget | null = event.currentTarget;
    if (!(button instanceof Element)) {
      return;
    }
    const box: DOMRect = button.getBoundingClientRect();
    this.bookmarkPage.emit({ x: box.x, y: box.y, width: box.width, height: box.height });
  }
}
