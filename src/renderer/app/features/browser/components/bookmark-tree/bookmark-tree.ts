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
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';

/**
 * Bookmarks as a tree, folders opening in place. Used by the side panel.
 */
@Component({
  selector: 'app-bookmark-tree',
  imports: [Icon],
  templateUrl: './bookmark-tree.html',
  styleUrl: './bookmark-tree.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BookmarkTree {
  public readonly nodes: InputSignal<ReadonlyArray<BookmarkNode>> = input.required<ReadonlyArray<BookmarkNode>>();
  public readonly open: OutputEmitterRef<string> = output<string>();

  protected readonly folder: BookmarkKind = BookmarkKind.Folder;
  protected readonly expanded: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());

  protected toggle(id: string): void {
    const next: Set<string> = new Set<string>(this.expanded());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.expanded.set(next);
  }

  protected choose(node: BookmarkNode): void {
    if (node.kind === BookmarkKind.Folder) {
      this.toggle(node.id);
    } else if (node.url !== undefined) {
      this.open.emit(node.url);
    }
  }

  protected forward(url: string): void {
    this.open.emit(url);
  }
}
