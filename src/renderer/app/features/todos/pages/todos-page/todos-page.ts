import { DOCUMENT } from '@angular/common';
import {
  type AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Inject,
  type OnDestroy,
  type OnInit,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { EmptyState } from '@pebble/components/empty-state/empty-state';
import { Kbd } from '@pebble/components/kbd/kbd';
import { SplitPane } from '@pebble/components/split-pane/split-pane';
import { Intent } from '@pebble/core/intent';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import { PebbleDialog } from '@pebble/services/pebble-dialog';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import { localDateOf } from '@shared/todos/local-date-of';
import type { SmartListCounts } from '@shared/todos/smart-list-counts';
import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';
import type { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';

import { listenForNewItem } from '../../../../shared/parts/listen-for-new-item';

import { ImportRemoteDialog } from '../../components/import-remote-dialog/import-remote-dialog';
import { ListSettingsDialog } from '../../components/list-settings-dialog/list-settings-dialog';
import { TodoDetail } from '../../components/todo-detail/todo-detail';
import { TodoListPane } from '../../components/todo-list-pane/todo-list-pane';
import { TodoSidebar } from '../../components/todo-sidebar/todo-sidebar';
import type { ImportRemoteData } from '../../models/import-remote-data';
import type { ListSettingsData } from '../../models/list-settings-data';
import type { ReorderMove } from '../../models/reorder-move';
import { smartListEntries } from '../../models/smart-list-entries';
import type { SmartListEntry } from '../../models/smart-list-entry';
import type { TodoCompletion } from '../../models/todo-completion';
import { TodosStore } from '../../services/todos-store';

/**
 * The to-dos part: lists on the left, the to-dos showing in the middle, the open to-do on the
 * right. Keyboard: N adds, / searches, ↑↓ (or J K) move, Space completes, ⌥↑↓ reorders, Delete
 * deletes, Esc closes, ⌘1–⌘5 pick the smart lists.
 */
@Component({
  selector: 'app-todos-page',
  imports: [EmptyState, Kbd, SplitPane, TodoDetail, TodoListPane, TodoSidebar],
  templateUrl: './todos-page.html',
  styleUrl: './todos-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:keydown)': 'onKeydown($event)',
  },
})
export class TodosPage implements OnInit, AfterViewInit, OnDestroy {
  protected readonly paneSizes: WritableSignal<ReadonlyArray<number>> = signal<ReadonlyArray<number>>([240, 440]);
  protected readonly today: string = localDateOf(new Date());
  protected readonly lists: Signal<ReadonlyArray<TodoListSummary>>;
  protected readonly counts: Signal<SmartListCounts>;
  protected readonly selection: Signal<TodoQuery>;
  protected readonly openTodos: Signal<ReadonlyArray<Todo>>;
  protected readonly doneTodos: Signal<ReadonlyArray<Todo>>;
  protected readonly currentList: Signal<TodoListSummary | undefined>;
  protected readonly openTodo: Signal<Todo | undefined>;
  protected readonly openTodoId: Signal<TodoId | undefined>;
  protected readonly canReorder: Signal<boolean>;
  protected readonly heading: Signal<string>;
  protected readonly icon: Signal<string>;
  protected readonly emptyText: Signal<string>;

  private readonly listPane: Signal<TodoListPane> = viewChild.required(TodoListPane);
  private readonly detail: Signal<TodoDetail | undefined> = viewChild(TodoDetail);

  public constructor(
    private readonly store: TodosStore,
    private readonly dialogs: PebbleDialog,
    private readonly confirm: PebbleConfirm,
    private readonly toasts: PebbleToasts,
    @Inject(DOCUMENT) private readonly document: Document,
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly destroyRef: DestroyRef,
  ) {
    this.lists = store.lists;
    this.counts = store.counts;
    this.selection = store.selection;
    this.openTodos = store.openTodos;
    this.doneTodos = store.doneTodos;
    this.currentList = store.currentList;
    this.openTodo = store.openTodo;
    this.openTodoId = store.openTodoId;
    this.canReorder = store.canReorder;
    this.heading = computed<string>(
      (): string => store.currentList()?.name ?? store.currentSmartList()?.label ?? 'Search',
    );
    this.icon = computed<string>((): string => store.currentList()?.icon ?? store.currentSmartList()?.icon ?? 'search');
    this.emptyText = computed<string>((): string => {
      if (store.search().trim() !== '') {
        return 'No to-do matches the search.';
      }
      return store.currentSmartList()?.emptyText ?? 'Add a to-do above.';
    });
  }

  public ngOnInit(): void {
    void this.store.start();
  }

  // File › New (⌘N) brings the user here with `new=1`: the quick add takes the keyboard. The list
  // pane exists only once the view does.
  public ngAfterViewInit(): void {
    listenForNewItem(this.route, this.router, this.destroyRef, (): void => {
      this.listPane().focusQuickAdd();
    });
  }

  public ngOnDestroy(): void {
    this.store.stop();
  }

  protected async select(selection: TodoQuery): Promise<void> {
    this.detail()?.flush();
    await this.store.select(selection);
  }

  protected async add(text: string): Promise<void> {
    await this.attempt('Orbit couldn’t add that to-do.', async (): Promise<void> => {
      await this.store.quickAdd(text);
    });
  }

  protected async complete(completion: TodoCompletion): Promise<void> {
    await this.attempt('Orbit couldn’t change that to-do.', async (): Promise<void> => {
      const result: CompleteTodoResult = await this.store.setCompleted(completion.todoId, completion.isCompleted);
      if (completion.isCompleted) {
        const next: string = result.next?.due === undefined ? '' : ` The next one is due ${result.next.due.date}.`;
        this.toasts.show(`Done: ${result.todo.title}.${next}`, Intent.Success, {
          label: 'Undo',
          run: (): void => {
            void this.undoComplete(result);
          },
        });
      }
    });
  }

  protected open(todoId: TodoId): void {
    this.detail()?.flush();
    this.store.open(todoId);
  }

  protected closeDetail(): void {
    this.detail()?.flush();
    this.store.open(undefined);
  }

  protected async update(todoId: TodoId, changes: TodoChanges): Promise<void> {
    await this.attempt('Orbit couldn’t save that change.', async (): Promise<void> => {
      await this.store.update(todoId, changes);
    });
  }

  protected async remove(todo: Todo): Promise<void> {
    const isSure: boolean = await this.confirm.ask({
      heading: `Delete “${todo.title}”?`,
      message: 'It is deleted from Orbit, and from the linked service if the list has one. Completing it keeps it.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (isSure) {
      await this.attempt('Orbit couldn’t delete that to-do.', async (): Promise<void> => {
        await this.store.remove(todo.id);
      });
    }
  }

  protected async reorder(move: ReorderMove): Promise<void> {
    await this.attempt('Orbit couldn’t save the new order.', async (): Promise<void> => {
      await this.store.reorder(move);
    });
  }

  protected async search(text: string): Promise<void> {
    await this.store.setSearch(text);
  }

  protected async createList(name: string): Promise<void> {
    await this.attempt('Orbit couldn’t add that list.', async (): Promise<void> => {
      await this.store.createList(name);
    });
  }

  protected openSettings(): void {
    const list: TodoListSummary | undefined = this.store.currentList();
    if (list !== undefined) {
      this.dialogs.open<boolean, ListSettingsData, ListSettingsDialog>(ListSettingsDialog, {
        data: { list, store: this.store },
        label: 'List settings',
        width: '34rem',
      });
    }
  }

  protected importService(): void {
    this.dialogs.open<boolean, ImportRemoteData, ImportRemoteDialog>(ImportRemoteDialog, {
      data: { store: this.store },
      label: 'Import a list',
    });
  }

  protected async syncCurrent(): Promise<void> {
    const listId: TodoListId | undefined = this.store.currentList()?.id;
    if (listId === undefined) {
      return;
    }
    try {
      const result: TodoSyncResult = await this.store.sync(listId);
      this.toasts.show(`Synced: ${String(result.pulled)} in, ${String(result.pushed)} out.`, Intent.Success);
    } catch {
      this.toasts.show('The sync failed. The list shows why.', Intent.Danger);
    }
  }

  protected async exportTodos(format: TodoFileFormat, listId: TodoListId | undefined): Promise<void> {
    await this.attempt('Orbit couldn’t export.', async (): Promise<void> => {
      const result: ExportTodosResult = await this.store.exportTodos(format, listId);
      if (result.isSaved) {
        this.toasts.show(`Saved ${result.fileName ?? 'the export'}.`, Intent.Success);
      }
    });
  }

  protected async importFile(format: TodoFileFormat): Promise<void> {
    await this.attempt('Orbit couldn’t read that file.', async (): Promise<void> => {
      const result: ImportTodosResult = await this.store.importTodos(format);
      if (result.isImported) {
        this.toasts.show(
          `Imported ${String(result.todoCount)} to-dos into ${String(result.listCount)} new list${result.listCount === 1 ? '' : 's'}.`,
          Intent.Success,
        );
      }
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (
      event.defaultPrevented ||
      this.document.querySelector('.cdk-dialog-container, .cdk-overlay-pane .pebble-menu') !== null
    ) {
      return;
    }
    const key: string = event.key.toLowerCase();
    if (event.metaKey || event.ctrlKey) {
      this.onCommand(event, key);
      return;
    }
    if (this.isTyping(event.target)) {
      return;
    }
    const isControl: boolean = event.target instanceof HTMLButtonElement;
    switch (key) {
      case 'n':
        this.handled(event, (): void => {
          this.listPane().focusQuickAdd();
        });
        break;
      case '/':
        this.handled(event, (): void => {
          this.listPane().focusSearch();
        });
        break;
      case 'arrowdown':
      case 'j':
        this.handled(event, (): void => {
          this.step(1, event.altKey);
        });
        break;
      case 'arrowup':
      case 'k':
        this.handled(event, (): void => {
          this.step(-1, event.altKey);
        });
        break;
      case ' ':
      case 'x':
        if (!isControl || key === 'x') {
          this.handled(event, (): void => {
            this.toggleOpen();
          });
        }
        break;
      case 'delete':
      case 'backspace':
        this.handled(event, (): void => {
          const todo: Todo | undefined = this.store.openTodo();
          if (todo !== undefined) {
            void this.remove(todo);
          }
        });
        break;
      case 'escape':
        this.handled(event, (): void => {
          this.closeDetail();
        });
        break;
      default:
        break;
    }
  }

  // ⌘N is the application menu's New, which comes back here as `new=1`.
  private onCommand(event: KeyboardEvent, key: string): void {
    if (key === 'f') {
      this.handled(event, (): void => {
        this.listPane().focusSearch();
      });
    } else if (/^[1-5]$/.test(key)) {
      const entry: SmartListEntry | undefined = smartListEntries[Number(key) - 1];
      if (entry !== undefined) {
        this.handled(event, (): void => {
          void this.select({ smartList: entry.kind });
        });
      }
    }
  }

  /** Moves the open to-do up or down the list, or (with ⌥) moves it there in the list's order. */
  private step(direction: number, isReordering: boolean): void {
    const todos: ReadonlyArray<Todo> = this.store.openTodos();
    const current: number = todos.findIndex((todo: Todo): boolean => todo.id === this.store.openTodoId());
    const target: number = Math.max(0, Math.min(todos.length - 1, current + direction));
    if (isReordering && current >= 0) {
      void this.reorder({ from: current, to: target });
      return;
    }
    const next: Todo | undefined = todos[current < 0 ? 0 : target];
    if (next !== undefined) {
      this.open(next.id);
    }
  }

  private toggleOpen(): void {
    const todo: Todo | undefined = this.store.openTodo();
    if (todo !== undefined) {
      void this.complete({ todoId: todo.id, isCompleted: todo.completedAt === undefined });
    }
  }

  private async undoComplete(result: CompleteTodoResult): Promise<void> {
    await this.store.setCompleted(result.todo.id, false);
    if (result.next !== undefined) {
      await this.store.remove(result.next.id);
    }
  }

  private handled(event: KeyboardEvent, action: () => void): void {
    event.preventDefault();
    action();
  }

  private isTyping(target: EventTarget | null): boolean {
    return (
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLElement && target.isContentEditable)
    );
  }

  private async attempt(failure: string, work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch {
      this.toasts.show(failure, Intent.Danger);
    }
  }
}
