import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  type InputSignal,
  output,
  type OutputEmitterRef,
  signal,
  type Signal,
  type WritableSignal,
} from '@angular/core';
import { Icon } from '@pebble/components/icon/icon';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';

import { webHostOf } from '../../services/web-host-of';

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
  /** Site icons by host. */
  public readonly icons: InputSignal<ReadonlyMap<string, string>> = input<ReadonlyMap<string, string>>(
    new Map<string, string>(),
  );
  public readonly open: OutputEmitterRef<string> = output<string>();

  protected readonly folder: BookmarkKind = BookmarkKind.Folder;
  protected readonly expanded: WritableSignal<ReadonlySet<string>> = signal<ReadonlySet<string>>(new Set<string>());
  /** Each bookmark's site icon, by the bookmark's id. */
  protected readonly nodeIcons: Signal<ReadonlyMap<string, string>> = computed<ReadonlyMap<string, string>>(
    (): ReadonlyMap<string, string> => {
      const icons: ReadonlyMap<string, string> = this.icons();
      const found: Map<string, string> = new Map<string, string>();
      for (const node of this.nodes()) {
        const host: string | undefined = node.url === undefined ? undefined : webHostOf(node.url);
        const icon: string | undefined = host === undefined ? undefined : icons.get(host);
        if (icon !== undefined) {
          found.set(node.id, icon);
        }
      }
      return found;
    },
  );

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
