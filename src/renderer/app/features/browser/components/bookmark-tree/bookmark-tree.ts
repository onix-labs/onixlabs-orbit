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
import { type FormControl, type FormGroup, NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Icon } from '@pebble/components/icon/icon';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { PopupPlacement } from '@shared/popups/popup-placement';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { AutoFocus } from '../../../../shared/ui/auto-focus/auto-focus';
import { webHostOf } from '../../services/web-host-of';
import type { BookmarkAction } from './bookmark-action';
import { BookmarkActionKind } from './bookmark-action-kind';
import { BookmarkTreeState } from './bookmark-tree-state';
import type { BookmarkEditControls } from './bookmark-edit-controls';
import { BookmarkMenuItem } from './bookmark-menu-item';
import { buildBookmarkMenu } from './build-bookmark-menu';
import { containsBookmarkNode } from './contains-bookmark-node';
import { DropPosition } from './drop-position';
import type { DropTarget } from './drop-target';

const fixedFolders: ReadonlySet<string> = new Set<string>([BookmarkFolderId.Bar, BookmarkFolderId.Other]);

/**
 * Bookmarks as a tree, folders opening in place, for the side panel. Each item has a menu (open,
 * edit, new folder, delete), renames happen in the list itself, and items are dragged to move them.
 * What the user asks for is reported as a {@link BookmarkAction}; the page carries it out.
 */
@Component({
  selector: 'app-bookmark-tree',
  imports: [AutoFocus, Icon, ReactiveFormsModule],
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
  /** The folder these items are in; `undefined` for the fixed folders at the top. */
  public readonly parentId: InputSignal<string | undefined> = input<string | undefined>(undefined);
  /** Whether items can be dragged to move them; not in a list of search results. */
  public readonly isReorderable: InputSignal<boolean> = input<boolean>(true);
  public readonly action: OutputEmitterRef<BookmarkAction> = output<BookmarkAction>();

  protected readonly folder: BookmarkKind = BookmarkKind.Folder;
  protected readonly before: DropPosition = DropPosition.Before;
  protected readonly after: DropPosition = DropPosition.After;
  protected readonly into: DropPosition = DropPosition.Into;
  /** The item being renamed in place. */
  protected readonly editingId: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  /** The folder a new folder is being named in. */
  protected readonly newFolderIn: WritableSignal<string | undefined> = signal<string | undefined>(undefined);
  protected readonly dropTarget: WritableSignal<DropTarget | undefined> = signal<DropTarget | undefined>(undefined);
  protected readonly expanded: Signal<ReadonlySet<string>>;
  protected readonly form: FormGroup<BookmarkEditControls>;
  protected readonly newFolderName: FormControl<string>;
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

  public constructor(
    private readonly bridge: OrbitBridge,
    private readonly shared: BookmarkTreeState,
    formBuilder: NonNullableFormBuilder,
  ) {
    this.form = formBuilder.group<BookmarkEditControls>({
      title: formBuilder.control<string>(''),
      url: formBuilder.control<string>(''),
    });
    this.newFolderName = formBuilder.control<string>('');
    this.expanded = shared.expanded.asReadonly();
  }

  protected choose(node: BookmarkNode): void {
    if (node.kind === BookmarkKind.Folder) {
      this.toggle(node.id);
    } else if (node.url !== undefined) {
      this.action.emit({ kind: BookmarkActionKind.Open, url: node.url });
    }
  }

  protected forward(action: BookmarkAction): void {
    this.action.emit(action);
  }

  protected async showMenu(event: MouseEvent, node: BookmarkNode): Promise<void> {
    event.preventDefault();
    const choice: string | undefined = await this.bridge.app.showMenu({
      anchor: { x: event.clientX, y: event.clientY, width: 0, height: 0 },
      placement: PopupPlacement.Pointer,
      label: node.title,
      entries: buildBookmarkMenu(node, fixedFolders.has(node.id)),
    });
    switch (choice) {
      case BookmarkMenuItem.Open:
        this.choose(node);
        return;
      case BookmarkMenuItem.OpenInNewTab:
        if (node.url !== undefined) {
          this.action.emit({ kind: BookmarkActionKind.OpenInNewTab, url: node.url });
        }
        return;
      case BookmarkMenuItem.Edit:
      case BookmarkMenuItem.Rename:
        this.form.setValue({ title: node.title, url: node.url ?? '' });
        this.editingId.set(node.id);
        return;
      case BookmarkMenuItem.NewFolder:
        this.shared.expanded.set(new Set<string>([...this.shared.expanded(), node.id]));
        this.newFolderName.setValue('');
        this.newFolderIn.set(node.id);
        return;
      case BookmarkMenuItem.Delete:
        this.action.emit({ kind: BookmarkActionKind.Remove, id: node.id });
        return;
      default:
        return;
    }
  }

  protected saveEdit(event: Event, node: BookmarkNode): void {
    event.preventDefault();
    if (this.editingId() !== node.id) {
      return;
    }
    this.editingId.set(undefined);
    const title: string = this.form.controls.title.value.trim();
    const url: string = this.form.controls.url.value.trim();
    if (title === '' || (title === node.title && (node.url === undefined || url === node.url))) {
      return;
    }
    this.action.emit(
      node.kind === BookmarkKind.Folder || url === ''
        ? { kind: BookmarkActionKind.Update, id: node.id, title }
        : { kind: BookmarkActionKind.Update, id: node.id, title, url },
    );
  }

  /** Focus leaving the fields altogether keeps what was typed, as pressing Return does. */
  protected leaveEdit(event: FocusEvent, node: BookmarkNode): void {
    const container: EventTarget | null = event.currentTarget;
    const next: EventTarget | null = event.relatedTarget;
    if (container instanceof Element && next instanceof Node && container.contains(next)) {
      return;
    }
    this.saveEdit(event, node);
  }

  protected cancelEdit(): void {
    this.editingId.set(undefined);
  }

  protected saveNewFolder(event: Event, folder: BookmarkNode): void {
    event.preventDefault();
    if (this.newFolderIn() !== folder.id) {
      return;
    }
    this.newFolderIn.set(undefined);
    const title: string = this.newFolderName.value.trim();
    if (title !== '') {
      this.action.emit({ kind: BookmarkActionKind.AddFolder, parentId: folder.id, title });
    }
  }

  protected cancelNewFolder(): void {
    this.newFolderIn.set(undefined);
  }

  protected startDrag(event: DragEvent, node: BookmarkNode): void {
    if (!this.isReorderable() || fixedFolders.has(node.id)) {
      event.preventDefault();
      return;
    }
    this.shared.dragged.set(node);
    if (event.dataTransfer !== null) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', node.url ?? node.title);
    }
  }

  protected endDrag(): void {
    this.shared.dragged.set(undefined);
    this.dropTarget.set(undefined);
  }

  protected dragOver(event: DragEvent, node: BookmarkNode): void {
    const dragged: BookmarkNode | undefined = this.shared.dragged();
    if (dragged === undefined || containsBookmarkNode(dragged, node.id)) {
      return;
    }
    const position: DropPosition = this.positionFor(event, node);
    // The fixed folders stay where they are: things only go into them.
    if (this.parentId() === undefined && position !== DropPosition.Into) {
      return;
    }
    event.preventDefault();
    if (event.dataTransfer !== null) {
      event.dataTransfer.dropEffect = 'move';
    }
    const current: DropTarget | undefined = this.dropTarget();
    if (current?.id !== node.id || current.position !== position) {
      this.dropTarget.set({ id: node.id, position });
    }
  }

  protected dragLeave(node: BookmarkNode): void {
    if (this.dropTarget()?.id === node.id) {
      this.dropTarget.set(undefined);
    }
  }

  protected drop(event: DragEvent, node: BookmarkNode, index: number): void {
    const dragged: BookmarkNode | undefined = this.shared.dragged();
    const target: DropTarget | undefined = this.dropTarget();
    this.endDrag();
    if (dragged === undefined || target?.id !== node.id) {
      return;
    }
    event.preventDefault();
    if (target.position === DropPosition.Into) {
      this.action.emit({
        kind: BookmarkActionKind.Move,
        id: dragged.id,
        parentId: node.id,
        index: node.children.length,
      });
      return;
    }
    const parentId: string | undefined = this.parentId();
    if (parentId === undefined) {
      return;
    }
    const place: number = target.position === DropPosition.After ? index + 1 : index;
    // The move's place is counted once the item has left its old place.
    const from: number = this.nodes().findIndex((candidate: BookmarkNode): boolean => candidate.id === dragged.id);
    const toIndex: number = from >= 0 && from < place ? place - 1 : place;
    this.action.emit({ kind: BookmarkActionKind.Move, id: dragged.id, parentId, index: toIndex });
  }

  private positionFor(event: DragEvent, node: BookmarkNode): DropPosition {
    const item: EventTarget | null = event.currentTarget;
    if (!(item instanceof Element)) {
      return DropPosition.Into;
    }
    const box: DOMRect = item.getBoundingClientRect();
    const share: number = box.height === 0 ? 0.5 : (event.clientY - box.top) / box.height;
    if (node.kind === BookmarkKind.Folder) {
      if (this.parentId() === undefined || (share >= 0.25 && share <= 0.75)) {
        return DropPosition.Into;
      }
      return share < 0.25 ? DropPosition.Before : DropPosition.After;
    }
    return share < 0.5 ? DropPosition.Before : DropPosition.After;
  }

  private toggle(id: string): void {
    const next: Set<string> = new Set<string>(this.shared.expanded());
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    this.shared.expanded.set(next);
  }
}
