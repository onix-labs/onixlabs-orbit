import type { TodoDue } from '@shared/todos/todo-due';
import { quickAddReminderAt } from '@shared/todos/quick-add-reminder-at';
import { computed, Injectable, signal, type Signal, type WritableSignal } from '@angular/core';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import { localDateOf } from '@shared/todos/local-date-of';
import { parseQuickAdd } from '@shared/todos/parse-quick-add';
import type { QuickAddResult } from '@shared/todos/quick-add-result';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import { SmartListKind } from '@shared/todos/smart-list-kind';
import type { Todo } from '@shared/todos/todo';
import type { TodoChanges } from '@shared/todos/todo-changes';
import type { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoSectionId } from '@shared/todos/todo-section-id';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import type { TodoSyncService } from '@shared/todos/todo-sync-service';
import type { TodosOverview } from '@shared/todos/todos-overview';
import type { UpdateTodoListRequest } from '@shared/todos/update-todo-list-request';
import type { AccountId } from '@shared/accounts/account-id';
import type { SmartListCounts } from '@shared/todos/smart-list-counts';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import type { ReorderMove } from '../models/reorder-move';
import { smartListEntries } from '../models/smart-list-entries';
import type { SmartListEntry } from '../models/smart-list-entry';
import type { SectionMove } from '../models/section-move';
import type { TodoArrangement } from '../models/todo-arrangement';
import type { TodoDrop } from '../models/todo-drop';
import type { TodoGroup } from '../models/todo-group';
import { groupBySection } from '../utils/group-by-section';

const noCounts: SmartListCounts = { today: 0, overdue: 0, upcoming: 0, flagged: 0, completed: 0, anytime: 0, all: 0 };

/**
 * The to-dos part's state for one window: the sidebar, the list showing, the open to-do and the
 * search. The main process owns the to-dos; this mirrors them and reloads when they change
 * elsewhere (an agent, a sync, a reminder, another window).
 */
@Injectable()
export class TodosStore {
  private readonly overviewState: WritableSignal<TodosOverview | undefined> = signal<TodosOverview | undefined>(
    undefined,
  );
  private readonly todosState: WritableSignal<ReadonlyArray<Todo>> = signal<ReadonlyArray<Todo>>([]);
  private readonly selectionState: WritableSignal<TodoQuery> = signal<TodoQuery>({ smartList: SmartListKind.Today });
  private readonly searchState: WritableSignal<string> = signal<string>('');
  private readonly openIdState: WritableSignal<TodoId | undefined> = signal<TodoId | undefined>(undefined);
  private readonly loadedState: WritableSignal<boolean> = signal<boolean>(false);
  private readonly todayState: WritableSignal<string> = signal<string>(localDateOf(new Date()));
  /** To-dos deleted with an Undo still on offer: out of sight, deleted once the offer ends. */
  private readonly removingState: WritableSignal<ReadonlySet<TodoId>> = signal<ReadonlySet<TodoId>>(new Set<TodoId>());
  private readonly removals: Map<TodoId, ReturnType<typeof setTimeout>> = new Map<
    TodoId,
    ReturnType<typeof setTimeout>
  >();
  private unsubscribe: Unsubscribe | undefined = undefined;
  private midnight: ReturnType<typeof setTimeout> | undefined = undefined;
  private loads: number = 0;

  /** Today on this computer's clock, which moves on at midnight (Today and overdue follow it). */
  public readonly today: Signal<string> = this.todayState.asReadonly();

  public readonly isLoaded: Signal<boolean> = this.loadedState.asReadonly();
  public readonly selection: Signal<TodoQuery> = this.selectionState.asReadonly();
  public readonly search: Signal<string> = this.searchState.asReadonly();
  public readonly openTodoId: Signal<TodoId | undefined> = this.openIdState.asReadonly();
  public readonly todos: Signal<ReadonlyArray<Todo>> = this.todosState.asReadonly();
  public readonly lists: Signal<ReadonlyArray<TodoListSummary>> = computed<ReadonlyArray<TodoListSummary>>(
    (): ReadonlyArray<TodoListSummary> => this.overviewState()?.lists ?? [],
  );
  public readonly counts: Signal<SmartListCounts> = computed<SmartListCounts>(
    (): SmartListCounts => this.overviewState()?.counts ?? noCounts,
  );
  public readonly tags: Signal<ReadonlyArray<string>> = computed<ReadonlyArray<string>>(
    (): ReadonlyArray<string> => this.overviewState()?.tags ?? [],
  );
  public readonly currentList: Signal<TodoListSummary | undefined> = computed<TodoListSummary | undefined>(
    (): TodoListSummary | undefined => {
      const listId: TodoListId | undefined = this.selectionState().listId;
      return this.lists().find((list: TodoListSummary): boolean => list.id === listId);
    },
  );
  public readonly currentSmartList: Signal<SmartListEntry | undefined> = computed<SmartListEntry | undefined>(
    (): SmartListEntry | undefined =>
      smartListEntries.find((entry: SmartListEntry): boolean => entry.kind === this.selectionState().smartList),
  );
  /** The sections of the list showing, in order. */
  public readonly sections: Signal<ReadonlyArray<TodoSection>> = computed<ReadonlyArray<TodoSection>>(
    (): ReadonlyArray<TodoSection> => {
      const listId: TodoListId | undefined = this.selectionState().listId;
      return (this.overviewState()?.sections ?? [])
        .filter((section: TodoSection): boolean => section.listId === listId)
        .sort((first: TodoSection, second: TodoSection): number => first.order - second.order);
    },
  );
  /** The tag showing on its own, from the sidebar's tag list. */
  public readonly currentTag: Signal<string | undefined> = computed<string | undefined>((): string | undefined => {
    const selection: TodoQuery = this.selectionState();
    return selection.listId === undefined && selection.smartList === undefined ? selection.tag : undefined;
  });
  private readonly visibleTodos: Signal<ReadonlyArray<Todo>> = computed<ReadonlyArray<Todo>>((): ReadonlyArray<Todo> =>
    this.todosState().filter((todo: Todo): boolean => !this.removingState().has(todo.id)),
  );
  /** The to-dos to work through: open ones, or (in Completed) the done ones. */
  public readonly openTodos: Signal<ReadonlyArray<Todo>> = computed<ReadonlyArray<Todo>>((): ReadonlyArray<Todo> =>
    this.selectionState().smartList === SmartListKind.Completed
      ? this.visibleTodos()
      : this.visibleTodos().filter(isTodoOpen),
  );
  /** A list's done to-dos, shown folded under the open ones. */
  public readonly doneTodos: Signal<ReadonlyArray<Todo>> = computed<ReadonlyArray<Todo>>((): ReadonlyArray<Todo> =>
    this.selectionState().smartList === SmartListKind.Completed
      ? []
      : this.visibleTodos().filter((todo: Todo): boolean => !isTodoOpen(todo)),
  );
  public readonly openTodo: Signal<Todo | undefined> = computed<Todo | undefined>((): Todo | undefined =>
    this.visibleTodos().find((todo: Todo): boolean => todo.id === this.openIdState()),
  );
  /** Dragging only means something in one list's own order, unsearched. */
  public readonly canReorder: Signal<boolean> = computed<boolean>(
    (): boolean => this.selectionState().listId !== undefined && this.searchState().trim() === '',
  );

  public constructor(private readonly bridge: OrbitBridge) {}

  public async start(): Promise<void> {
    if (this.unsubscribe !== undefined) {
      return;
    }
    this.unsubscribe = this.bridge.todos.onChanged((): void => {
      void this.refresh();
    });
    this.watchMidnight();
    await this.refresh();
    const first: TodoListSummary | undefined = this.lists()[0];
    if (first !== undefined && this.counts().today === 0) {
      await this.select({ listId: first.id });
    }
    this.loadedState.set(true);
  }

  public stop(): void {
    this.unsubscribe?.();
    this.unsubscribe = undefined;
    clearTimeout(this.midnight);
    this.midnight = undefined;
    // Leaving the page ends the Undo offers: what was deleted is deleted now.
    for (const todoId of [...this.removals.keys()]) {
      void this.finishRemoving(todoId);
    }
  }

  /**
   * Deletes a to-do with a chance to take it back: it leaves the list at once, and is deleted (in
   * Orbit, and at a linked service) only once `delay` has passed without {@link keep}.
   * @param todoId The to-do.
   * @param delay How long Undo is offered, in milliseconds.
   */
  public removeLater(todoId: TodoId, delay: number): void {
    if (this.openIdState() === todoId) {
      this.openIdState.set(undefined);
    }
    this.removingState.update((ids: ReadonlySet<TodoId>): ReadonlySet<TodoId> => new Set<TodoId>([...ids, todoId]));
    clearTimeout(this.removals.get(todoId));
    this.removals.set(
      todoId,
      setTimeout((): void => {
        void this.finishRemoving(todoId);
      }, delay),
    );
  }

  /** Takes back a {@link removeLater} whose Undo was pressed. */
  public keep(todoId: TodoId): void {
    clearTimeout(this.removals.get(todoId));
    this.removals.delete(todoId);
    this.removingState.update(
      (ids: ReadonlySet<TodoId>): ReadonlySet<TodoId> =>
        new Set<TodoId>([...ids].filter((id: TodoId): boolean => id !== todoId)),
    );
  }

  /**
   * Moves Today on when the day has changed, as after midnight or a night asleep (when a timer
   * can be late): the window calls this when it comes back to the front, too.
   */
  public async checkDay(): Promise<void> {
    const today: string = localDateOf(new Date());
    if (today !== this.todayState()) {
      this.todayState.set(today);
      await this.refresh();
    }
  }

  private watchMidnight(): void {
    clearTimeout(this.midnight);
    const now: Date = new Date();
    const next: Date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1);
    this.midnight = setTimeout((): void => {
      if (this.unsubscribe !== undefined) {
        this.watchMidnight();
        void this.checkDay();
      }
    }, next.getTime() - now.getTime());
  }

  /** Reloads the sidebar and the list showing. A slower, older load never overwrites a newer one. */
  public async refresh(): Promise<void> {
    const load: number = ++this.loads;
    const query: TodoQuery = { ...this.selectionState(), search: this.searchState().trim() || undefined };
    const [overview, todos]: [TodosOverview, ReadonlyArray<Todo>] = await Promise.all([
      this.bridge.todos.getOverview(),
      this.bridge.todos.listTodos(query),
    ]);
    if (load !== this.loads) {
      return;
    }
    this.overviewState.set(overview);
    this.todosState.set(todos);
    const selected: TodoListId | undefined = this.selectionState().listId;
    if (selected !== undefined && !overview.lists.some((list: TodoListSummary): boolean => list.id === selected)) {
      this.selectionState.set({ smartList: SmartListKind.Today });
      await this.refresh();
    }
  }

  public async select(selection: TodoQuery): Promise<void> {
    this.selectionState.set(selection);
    this.openIdState.set(undefined);
    await this.refresh();
  }

  public async setSearch(search: string): Promise<void> {
    this.searchState.set(search);
    await this.refresh();
  }

  public open(todoId: TodoId | undefined): void {
    this.openIdState.set(todoId);
  }

  /**
   * Adds a to-do from a quick-add line. In a smart list it goes to the first list, due today in
   * Today and flagged in Flagged, and with a tag showing it gets that tag, so it shows where it
   * was typed.
   */
  public async quickAdd(text: string): Promise<Todo | undefined> {
    const parsed: QuickAddResult = parseQuickAdd(text, new Date());
    const listId: TodoListId | undefined = this.selectionState().listId ?? this.lists()[0]?.id;
    if (parsed.title.trim() === '' || listId === undefined) {
      return undefined;
    }
    const smartList: SmartListKind | undefined = this.selectionState().smartList;
    const due: TodoDue | undefined =
      parsed.due ?? (smartList === SmartListKind.Today ? { date: localDateOf(new Date()) } : undefined);
    const reminderAt: string | null | undefined = quickAddReminderAt(parsed.reminder, due, new Date());
    const todo: Todo = await this.bridge.todos.createTodo({
      listId,
      todo: {
        title: parsed.title,
        due,
        ...(reminderAt === undefined ? {} : { reminderAt }),
        repeat: parsed.repeat,
        priority: parsed.priority,
        isFlagged: parsed.isFlagged || smartList === SmartListKind.Flagged,
        tags: [...new Set<string>([...parsed.tags, ...this.tagShowing()])],
      },
    });
    await this.refresh();
    return todo;
  }

  public async setCompleted(todoId: TodoId, isCompleted: boolean): Promise<CompleteTodoResult> {
    const result: CompleteTodoResult = await this.bridge.todos.completeTodo({ todoId, isCompleted });
    await this.refresh();
    return result;
  }

  public async update(todoId: TodoId, changes: TodoChanges): Promise<void> {
    await this.bridge.todos.updateTodo({ todoId, changes });
    await this.refresh();
  }

  private tagShowing(): ReadonlyArray<string> {
    const tag: string | undefined = this.currentTag();
    return tag === undefined ? [] : [tag];
  }

  private async finishRemoving(todoId: TodoId): Promise<void> {
    if (!this.removals.has(todoId)) {
      return;
    }
    clearTimeout(this.removals.get(todoId));
    this.removals.delete(todoId);
    try {
      await this.bridge.todos.deleteTodo({ todoId });
    } finally {
      this.keep(todoId);
      await this.refresh();
    }
  }

  public async remove(todoId: TodoId): Promise<void> {
    if (this.openIdState() === todoId) {
      this.openIdState.set(undefined);
    }
    await this.bridge.todos.deleteTodo({ todoId });
    await this.refresh();
  }

  /**
   * Acts on a to-do dropped onto the sidebar: a list moves it there, Today makes it due today
   * (keeping its time), Flagged flags it.
   */
  public async drop(drop: TodoDrop): Promise<void> {
    const todo: Todo | undefined = this.todosState().find((candidate: Todo): boolean => candidate.id === drop.todoId);
    const { listId, smartList }: TodoQuery = drop.target;
    let changes: TodoChanges | undefined = undefined;
    if (listId !== undefined && listId !== todo?.listId) {
      changes = { listId };
    } else if (smartList === SmartListKind.Today) {
      changes = { due: { ...todo?.due, date: localDateOf(new Date()) } };
    } else if (smartList === SmartListKind.Flagged && todo?.isFlagged !== true) {
      changes = { isFlagged: true };
    }
    if (changes !== undefined) {
      await this.update(drop.todoId, changes);
    }
  }

  public async addSection(name: string): Promise<void> {
    const listId: TodoListId | undefined = this.selectionState().listId;
    if (listId !== undefined && name.trim() !== '') {
      await this.bridge.todos.createSection({ listId, name: name.trim() });
      await this.refresh();
    }
  }

  public async renameSection(sectionId: TodoSectionId, name: string): Promise<void> {
    await this.bridge.todos.updateSection({ sectionId, name });
    await this.refresh();
  }

  public async toggleSection(section: TodoSection): Promise<void> {
    await this.bridge.todos.updateSection({ sectionId: section.id, isFolded: !section.isFolded });
    await this.refresh();
  }

  /** Deletes a section; its to-dos move up, out of any section. */
  public async deleteSection(sectionId: TodoSectionId): Promise<void> {
    await this.bridge.todos.deleteSection({ sectionId });
    await this.refresh();
  }

  /** Moves a section up (-1) or down (1) among the list's sections. */
  public async moveSection(move: SectionMove): Promise<void> {
    const order: Array<TodoSection> = [...this.sections()];
    const from: number = order.findIndex((section: TodoSection): boolean => section.id === move.section.id);
    const to: number = from + move.by;
    const [moved]: Array<TodoSection> = order.splice(from, 1);
    if (moved === undefined || to < 0 || to > order.length) {
      return;
    }
    order.splice(to, 0, moved);
    await this.bridge.todos.reorderSections({
      sectionIds: order.map((section: TodoSection): TodoSectionId => section.id),
    });
    await this.refresh();
  }

  /**
   * Puts a to-do at a place under a section (or above them all), in a list with sections: it joins
   * that section, and the list's order follows what shows.
   */
  public async arrange(arrangement: TodoArrangement): Promise<void> {
    const moved: Todo | undefined = this.openTodos().find((todo: Todo): boolean => todo.id === arrangement.todoId);
    if (moved === undefined || !this.canReorder()) {
      return;
    }
    const groups: ReadonlyArray<Array<Todo>> = groupBySection(
      this.openTodos().filter((todo: Todo): boolean => todo.id !== moved.id),
      this.sections(),
    ).map((group: TodoGroup): Array<Todo> => [...group.todos]);
    const sectionIndex: number =
      arrangement.sectionId === undefined
        ? 0
        : this.sections().findIndex((section: TodoSection): boolean => section.id === arrangement.sectionId) + 1;
    const target: Array<Todo> | undefined = groups[sectionIndex];
    if (target === undefined) {
      return;
    }
    target.splice(Math.max(0, Math.min(target.length, arrangement.index)), 0, {
      ...moved,
      sectionId: arrangement.sectionId,
    });
    const ordered: ReadonlyArray<Todo> = [...groups.flat(), ...this.doneTodos()];
    // Shown at once, so the row doesn't jump back while the main process saves.
    this.todosState.set(ordered.map((todo: Todo, index: number): Todo => ({ ...todo, order: index })));
    if (moved.sectionId !== arrangement.sectionId) {
      await this.bridge.todos.updateTodo({ todoId: moved.id, changes: { sectionId: arrangement.sectionId ?? null } });
    }
    await this.bridge.todos.reorderTodos({ todoIds: ordered.map((todo: Todo): TodoId => todo.id) });
    await this.refresh();
  }

  /** Moves an open to-do within the list showing; done ones keep their places after. */
  public async reorder(move: ReorderMove): Promise<void> {
    const open: Array<Todo> = [...this.openTodos()];
    const [moved]: Array<Todo> = open.splice(move.from, 1);
    if (moved === undefined || !this.canReorder() || move.from === move.to) {
      return;
    }
    open.splice(Math.max(0, Math.min(open.length, move.to)), 0, moved);
    const ordered: ReadonlyArray<Todo> = [...open, ...this.doneTodos()];
    // Shown at once, so the row doesn't jump back while the main process saves the order.
    this.todosState.set(ordered.map((todo: Todo, index: number): Todo => ({ ...todo, order: index })));
    await this.bridge.todos.reorderTodos({ todoIds: ordered.map((todo: Todo): TodoId => todo.id) });
    await this.refresh();
  }

  /** Renames a tag on every to-do, following it when it is the one showing. */
  public async renameTag(from: string, to: string): Promise<void> {
    await this.bridge.todos.renameTag({ from, to });
    if (this.currentTag() === from) {
      await this.select({ tag: to });
    } else {
      await this.refresh();
    }
  }

  /** Takes a tag off every to-do; when it was showing, Today shows instead. */
  public async deleteTag(tag: string): Promise<void> {
    await this.bridge.todos.deleteTag({ tag });
    if (this.currentTag() === tag) {
      await this.select({ smartList: SmartListKind.Today });
    } else {
      await this.refresh();
    }
  }

  public async createList(name: string): Promise<TodoList | undefined> {
    if (name.trim() === '') {
      return undefined;
    }
    const list: TodoList = await this.bridge.todos.createList({ name: name.trim() });
    await this.select({ listId: list.id });
    return list;
  }

  public async updateList(request: UpdateTodoListRequest): Promise<void> {
    await this.bridge.todos.updateList(request);
    await this.refresh();
  }

  /**
   * @param listId The list.
   * @param alsoAtService Also delete the linked service's copy, with its to-dos there.
   */
  public async deleteList(listId: TodoListId, alsoAtService: boolean = false): Promise<void> {
    await this.bridge.todos.deleteList({ listId, alsoAtService });
    await this.refresh();
  }

  public async linkServices(): Promise<ReadonlyArray<TodoLinkServiceInfo>> {
    return this.bridge.todos.getLinkServices();
  }

  public async remoteLists(
    service: TodoSyncService,
    accountId: AccountId | undefined,
  ): Promise<ReadonlyArray<RemoteTodoList>> {
    return this.bridge.todos.listRemoteLists({ service, accountId });
  }

  public async link(
    listId: TodoListId,
    service: TodoSyncService,
    accountId: AccountId | undefined,
    remoteListId: string | undefined,
  ): Promise<TodoList> {
    const list: TodoList = await this.bridge.todos.linkList({ listId, service, accountId, remoteListId });
    await this.refresh();
    return list;
  }

  public async unlink(listId: TodoListId): Promise<void> {
    await this.bridge.todos.unlinkList({ listId });
    await this.refresh();
  }

  public async sync(listId: TodoListId): Promise<TodoSyncResult> {
    try {
      return await this.bridge.todos.syncList({ listId });
    } finally {
      await this.refresh();
    }
  }

  public async move(listId: TodoListId, service: TodoSyncService, accountId: AccountId | undefined): Promise<TodoList> {
    try {
      return await this.bridge.todos.moveList({ listId, service, accountId });
    } finally {
      await this.refresh();
    }
  }

  public async importRemote(
    service: TodoSyncService,
    accountId: AccountId | undefined,
    remoteListId: string,
  ): Promise<TodoList> {
    const list: TodoList = await this.bridge.todos.importRemoteList({ service, accountId, remoteListId });
    await this.select({ listId: list.id });
    return list;
  }

  public async exportTodos(format: TodoFileFormat, listId: TodoListId | undefined): Promise<ExportTodosResult> {
    return this.bridge.todos.exportTodos({ format, listId });
  }

  public async importTodos(format: TodoFileFormat): Promise<ImportTodosResult> {
    const result: ImportTodosResult = await this.bridge.todos.importTodos({ format });
    await this.refresh();
    return result;
  }
}
