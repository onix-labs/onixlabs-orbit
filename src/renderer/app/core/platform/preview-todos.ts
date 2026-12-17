import type { DeleteTodoListRequest } from '@shared/todos/delete-todo-list-request';
import { defaultReminderAt } from '@shared/todos/default-reminder-at';
import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { defaultQuickAddShortcut } from '@shared/todos/default-quick-add-shortcut';
import type { QuickAddShortcutState } from '@shared/todos/quick-add-shortcut-state';
import type { SetQuickAddShortcutRequest } from '@shared/todos/set-quick-add-shortcut-request';
import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { TodosApi } from '@shared/ipc/todos-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import { addDays } from '@shared/todos/add-days';
import type { CompleteTodoRequest } from '@shared/todos/complete-todo-request';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import { countSmartLists } from '@shared/todos/count-smart-lists';
import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { CreateTodoListRequest } from '@shared/todos/create-todo-list-request';
import type { CreateTodoRequest } from '@shared/todos/create-todo-request';
import { createTodoSectionId } from '@shared/todos/create-todo-section-id';
import { createTodoStepId } from '@shared/todos/create-todo-step-id';
import type { CreateTodoSectionRequest } from '@shared/todos/create-todo-section-request';
import type { ReorderTodoSectionsRequest } from '@shared/todos/reorder-todo-sections-request';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoSectionRequest } from '@shared/todos/todo-section-request';
import type { UpdateTodoSectionRequest } from '@shared/todos/update-todo-section-request';
import type { ExportTodosRequest } from '@shared/todos/export-todos-request';
import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import type { ImportRemoteListRequest } from '@shared/todos/import-remote-list-request';
import type { ImportTodosRequest } from '@shared/todos/import-todos-request';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import { isAfterRepeatEnd } from '@shared/todos/is-after-repeat-end';
import { isTodoOpen } from '@shared/todos/is-todo-open';
import type { LinkTodoListRequest } from '@shared/todos/link-todo-list-request';
import type { ListRemoteListsRequest } from '@shared/todos/list-remote-lists-request';
import { localDateOf } from '@shared/todos/local-date-of';
import type { MoveTodoListRequest } from '@shared/todos/move-todo-list-request';
import { nextOccurrence } from '@shared/todos/next-occurrence';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { ReorderTodoListsRequest } from '@shared/todos/reorder-todo-lists-request';
import type { RenameTodoTagRequest } from '@shared/todos/rename-todo-tag-request';
import type { ReorderTodosRequest } from '@shared/todos/reorder-todos-request';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import { selectTodos } from '@shared/todos/select-todos';
import type { Todo } from '@shared/todos/todo';
import type { TodoDraft } from '@shared/todos/todo-draft';
import type { TodoDue } from '@shared/todos/todo-due';
import { TodoFileFormat } from '@shared/todos/todo-file-format';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import { TodoListColour } from '@shared/todos/todo-list-colour';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoListRequest } from '@shared/todos/todo-list-request';
import type { TodoListSummary } from '@shared/todos/todo-list-summary';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoRequest } from '@shared/todos/todo-request';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodoStepChange } from '@shared/todos/todo-step-change';
import type { TodoStepDraft } from '@shared/todos/todo-step-draft';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import type { TodoTagRequest } from '@shared/todos/todo-tag-request';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import type { TodosChangedListener } from '@shared/todos/todos-changed-listener';
import type { TodosOverview } from '@shared/todos/todos-overview';
import type { UpdateTodoListRequest } from '@shared/todos/update-todo-list-request';
import type { UpdateTodoRequest } from '@shared/todos/update-todo-request';
import { Weekday } from '@shared/todos/weekday';
import type { AddFileAttachmentRequest } from '@shared/notes/add-file-attachment-request';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { isAttachmentId } from '@shared/notes/is-attachment-id';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { AddTodoAttachmentRequest } from '@shared/todos/add-todo-attachment-request';
import type { OpenTodoAttachmentRequest } from '@shared/todos/open-todo-attachment-request';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoAttachmentRequest } from '@shared/todos/todo-attachment-request';

const previewAccountText: string = 'account-preview';
const previewAccount: AccountId | undefined = isAccountId(previewAccountText) ? previewAccountText : undefined;

const colours: ReadonlyArray<TodoListColour> = Object.values(TodoListColour);

/**
 * In-memory to-dos for {@link PreviewOrbitBridge}, with sample lists, so the part can be seen and
 * tested without the main process. It follows the same rules for smart lists, search and repeats,
 * through the same shared functions.
 */
export class PreviewTodos implements TodosApi {
  /** What the last export would have saved. */
  public lastExport: ExportTodosRequest | undefined = undefined;
  /** The lists the next import adds; none by default, as if the user cancelled. */
  public nextImport: ReadonlyArray<TodoDraft> = [];

  private lists: Array<TodoList> = [];
  private todos: Array<Todo> = [];
  private sections: Array<TodoSection> = [];
  private readonly listeners: Set<TodosChangedListener> = new Set<TodosChangedListener>();
  private reminderSettings: TodoReminderSettings = defaultTodoReminderSettings;
  private quickAddShortcut: QuickAddShortcutState = { shortcut: defaultQuickAddShortcut, isActive: true };
  private readonly remoteLists: ReadonlyArray<RemoteTodoList> = [
    { id: 'remote-tasks', name: 'Tasks' },
    { id: 'remote-holiday', name: 'Holiday packing' },
  ];

  public constructor(withSamples: boolean = true) {
    if (withSamples) {
      this.addSamples();
    }
  }

  public async getOverview(): Promise<TodosOverview> {
    return Promise.resolve(this.overview());
  }

  public async listTodos(query: TodoQuery): Promise<ReadonlyArray<Todo>> {
    return Promise.resolve(selectTodos(this.todos, query, this.today()));
  }

  public async createList(request: CreateTodoListRequest): Promise<TodoList> {
    const now: string = new Date().toISOString();
    const list: TodoList = {
      id: createTodoListId(),
      name: request.name.trim(),
      colour: request.colour ?? colours[this.lists.length % colours.length] ?? TodoListColour.Blue,
      icon: request.icon ?? 'list',
      order: this.lists.length,
      createdAt: now,
      updatedAt: now,
    };
    this.lists.push(list);
    this.changed();
    return Promise.resolve(list);
  }

  public async updateList(request: UpdateTodoListRequest): Promise<TodoList> {
    const list: TodoList = this.list(request.listId);
    const updated: TodoList = {
      ...list,
      name: request.name ?? list.name,
      colour: request.colour ?? list.colour,
      icon: request.icon ?? list.icon,
    };
    this.replaceList(updated);
    return Promise.resolve(updated);
  }

  public readonly deletedAtService: Array<TodoListId> = [];
  /** Sources opened, for tests; the preview has no Mail or browser to show them in. */
  public readonly openedSources: Array<TodoId> = [];
  /** The files the file chooser hands over next; none by default, as if the user cancelled. */
  public toChoose: ReadonlyArray<AddFileAttachmentRequest> = [];
  /** Files opened and saved, for tests. */
  public readonly openedAttachments: Array<AttachmentId> = [];
  public readonly savedAttachments: Array<AttachmentId> = [];
  private readonly attachments: Map<TodoId, ReadonlyArray<TodoAttachment>> = new Map<
    TodoId,
    ReadonlyArray<TodoAttachment>
  >();
  private attachmentCount: number = 0;

  public async deleteList(request: DeleteTodoListRequest): Promise<TodosOverview> {
    if (request.alsoAtService === true) {
      this.deletedAtService.push(request.listId);
    }
    this.lists = this.lists.filter((list: TodoList): boolean => list.id !== request.listId);
    this.todos = this.todos.filter((todo: Todo): boolean => todo.listId !== request.listId);
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async reorderLists(request: ReorderTodoListsRequest): Promise<TodosOverview> {
    this.lists = this.lists
      .map((list: TodoList): TodoList => ({ ...list, order: request.listIds.indexOf(list.id) }))
      .sort((first: TodoList, second: TodoList): number => first.order - second.order);
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async createTodo(request: CreateTodoRequest): Promise<Todo> {
    this.list(request.listId);
    const todo: Todo = this.fromDraft(request.listId, request.todo);
    this.todos.push(todo);
    this.changed();
    return Promise.resolve(todo);
  }

  public async updateTodo(request: UpdateTodoRequest): Promise<Todo> {
    const todo: Todo = this.todo(request.todoId);
    const { changes } = request;
    const updated: Todo = {
      ...todo,
      listId: changes.listId ?? todo.listId,
      sectionId:
        changes.sectionId === undefined
          ? changes.listId === undefined || changes.listId === todo.listId
            ? todo.sectionId
            : undefined
          : (changes.sectionId ?? undefined),
      title: changes.title ?? todo.title,
      notes: changes.notes ?? todo.notes,
      due: changes.due === undefined ? todo.due : (changes.due ?? undefined),
      startDate: changes.startDate === undefined ? todo.startDate : (changes.startDate ?? undefined),
      reminderAt: changes.reminderAt === undefined ? todo.reminderAt : (changes.reminderAt ?? undefined),
      repeat: changes.repeat === undefined ? todo.repeat : (changes.repeat ?? undefined),
      priority: changes.priority ?? todo.priority,
      isFlagged: changes.isFlagged ?? todo.isFlagged,
      tags: changes.tags ?? todo.tags,
      steps:
        changes.steps?.map((step: TodoStepChange): TodoStep => ({
          id: step.id ?? createTodoStepId(),
          title: step.title,
          isCompleted: step.isCompleted,
        })) ?? todo.steps,
      updatedAt: new Date().toISOString(),
    };
    this.replaceTodo(updated);
    return Promise.resolve(updated);
  }

  public async completeTodo(request: CompleteTodoRequest): Promise<CompleteTodoResult> {
    const todo: Todo = this.todo(request.todoId);
    const updated: Todo = {
      ...todo,
      completedAt: request.isCompleted ? new Date().toISOString() : undefined,
      isArchived: request.isCompleted ? todo.isArchived : false,
    };
    this.replaceTodo(updated);
    let next: Todo | undefined = undefined;
    const nextDue: TodoDue | undefined =
      todo.repeat === undefined ? undefined : nextOccurrence(todo.due ?? { date: this.today() }, todo.repeat);
    if (
      request.isCompleted &&
      todo.completedAt === undefined &&
      todo.repeat !== undefined &&
      nextDue !== undefined &&
      !isAfterRepeatEnd(todo.repeat, nextDue.date)
    ) {
      next = {
        ...this.fromDraft(todo.listId, { ...todo, completedAt: undefined, steps: [] }),
        due: nextDue,
        steps: todo.steps.map((step: TodoStep): TodoStep => ({ ...step, id: createTodoStepId(), isCompleted: false })),
      };
      this.todos.push(next);
      this.changed();
    }
    return Promise.resolve({ todo: updated, next });
  }

  public async openSource(request: TodoRequest): Promise<boolean> {
    const todo: Todo | undefined = this.todos.find((candidate: Todo): boolean => candidate.id === request.todoId);
    if (todo?.source === undefined) {
      return Promise.resolve(false);
    }
    this.openedSources.push(todo.id);
    return Promise.resolve(true);
  }

  public async listAttachments(request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>> {
    return Promise.resolve(this.attachments.get(request.todoId) ?? []);
  }

  public async chooseAttachments(request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>> {
    for (const file of this.toChoose) {
      await this.addAttachment({ todoId: request.todoId, fileName: file.fileName, bytes: file.bytes });
    }
    return this.listAttachments(request);
  }

  public async addAttachment(request: AddTodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> {
    const isPdf: boolean = request.bytes[0] === 0x25 && request.bytes[1] === 0x50;
    const extension: string = /\.([a-z0-9]{1,10})$/i.exec(request.fileName)?.[1]?.toLowerCase() ?? 'bin';
    this.attachmentCount += 1;
    const id: string = `${this.attachmentCount.toString(16).padStart(64, 'e')}.${extension}`;
    if (!isAttachmentId(id)) {
      throw new Error('Could not make an attachment id.');
    }
    const kept: ReadonlyArray<TodoAttachment> = this.attachments.get(request.todoId) ?? [];
    this.attachments.set(request.todoId, [
      ...kept,
      {
        id,
        fileName: request.fileName,
        mediaType: isPdf ? 'application/pdf' : 'application/octet-stream',
        size: request.bytes.byteLength,
        addedAt: new Date().toISOString(),
      },
    ]);
    return this.listAttachments(request);
  }

  public async removeAttachment(request: TodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> {
    this.attachments.set(
      request.todoId,
      (this.attachments.get(request.todoId) ?? []).filter(
        (attachment: TodoAttachment): boolean => attachment.id !== request.attachmentId,
      ),
    );
    return this.listAttachments(request);
  }

  /** Programs ask first, as in the main process. */
  public async openAttachment(request: OpenTodoAttachmentRequest): Promise<OpenNoteAttachmentResult> {
    const attachment: TodoAttachment | undefined = this.attachmentOf(request);
    if (attachment === undefined) {
      throw new Error('That file is not attached to the to-do.');
    }
    const isProgram: boolean = /\.(exe|app|dmg|pkg|sh)$/i.test(attachment.fileName);
    if (isProgram && !request.isConfirmed) {
      return Promise.resolve({ isOpened: false, risk: NoteAttachmentRisk.Dangerous });
    }
    this.openedAttachments.push(attachment.id);
    return Promise.resolve(isProgram ? { isOpened: true, risk: NoteAttachmentRisk.Dangerous } : { isOpened: true });
  }

  public async saveAttachmentAs(request: TodoAttachmentRequest): Promise<boolean> {
    const attachment: TodoAttachment | undefined = this.attachmentOf(request);
    if (attachment !== undefined) {
      this.savedAttachments.push(attachment.id);
    }
    return Promise.resolve(attachment !== undefined);
  }

  public async deleteTodo(request: TodoRequest): Promise<TodosOverview> {
    this.todos = this.todos.filter((todo: Todo): boolean => todo.id !== request.todoId);
    this.attachments.delete(request.todoId);
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async reorderTodos(request: ReorderTodosRequest): Promise<TodosOverview> {
    this.todos = this.todos.map((todo: Todo): Todo =>
      request.todoIds.includes(todo.id) ? { ...todo, order: request.todoIds.indexOf(todo.id) } : todo,
    );
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async renameTag(request: RenameTodoTagRequest): Promise<TodosOverview> {
    this.todos = this.todos.map((todo: Todo): Todo => ({
      ...todo,
      tags: [...new Set<string>(todo.tags.map((tag: string): string => (tag === request.from ? request.to : tag)))],
    }));
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async deleteTag(request: TodoTagRequest): Promise<TodosOverview> {
    this.todos = this.todos.map((todo: Todo): Todo => ({
      ...todo,
      tags: todo.tags.filter((tag: string): boolean => tag !== request.tag),
    }));
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async createSection(request: CreateTodoSectionRequest): Promise<TodoSection> {
    const now: string = new Date().toISOString();
    const section: TodoSection = {
      id: createTodoSectionId(),
      listId: request.listId,
      name: request.name.trim(),
      order: this.sections.filter((item: TodoSection): boolean => item.listId === request.listId).length,
      isFolded: false,
      createdAt: now,
      updatedAt: now,
    };
    this.sections.push(section);
    this.changed();
    return Promise.resolve(section);
  }

  public async updateSection(request: UpdateTodoSectionRequest): Promise<TodoSection> {
    const section: TodoSection | undefined = this.sections.find(
      (item: TodoSection): boolean => item.id === request.sectionId,
    );
    if (section === undefined) {
      throw new Error(`There is no to-do section ${request.sectionId}.`);
    }
    const updated: TodoSection = {
      ...section,
      name: request.name ?? section.name,
      isFolded: request.isFolded ?? section.isFolded,
    };
    this.sections = this.sections.map((item: TodoSection): TodoSection => (item.id === updated.id ? updated : item));
    this.changed();
    return Promise.resolve(updated);
  }

  public async deleteSection(request: TodoSectionRequest): Promise<TodosOverview> {
    this.sections = this.sections.filter((item: TodoSection): boolean => item.id !== request.sectionId);
    this.todos = this.todos.map((todo: Todo): Todo =>
      todo.sectionId === request.sectionId ? { ...todo, sectionId: undefined } : todo,
    );
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async reorderSections(request: ReorderTodoSectionsRequest): Promise<TodosOverview> {
    this.sections = this.sections.map((item: TodoSection): TodoSection =>
      request.sectionIds.includes(item.id) ? { ...item, order: request.sectionIds.indexOf(item.id) } : item,
    );
    this.changed();
    return Promise.resolve(this.overview());
  }

  public async getLinkServices(): Promise<ReadonlyArray<TodoLinkServiceInfo>> {
    return Promise.resolve([
      {
        service: TodoSyncService.MicrosoftTodo,
        label: 'Microsoft To Do',
        isAvailable: previewAccount !== undefined,
        isExperimental: false,
        needsAccount: true,
        accounts:
          previewAccount === undefined ? [] : [{ id: previewAccount, email: 'you@outlook.com', displayName: 'You' }],
        note: 'Microsoft is retiring To Do in 2027. Orbit keeps its own copy, and Move takes a list to another service.',
        limits:
          'To Do’s Important star is Orbit’s high priority; medium and low stay in Orbit, as To Do has only the star. ' +
          'The flag, start dates, due times and sections stay in Orbit too: To Do has nowhere to keep them.',
      },
      {
        service: TodoSyncService.AppleReminders,
        label: 'Apple Reminders',
        isAvailable: true,
        isExperimental: true,
        needsAccount: false,
        accounts: [],
        note: 'Experimental. macOS asks once for permission to control Reminders.',
        limits:
          'Repeats, steps, tags, start dates and sections stay in Orbit: Reminders can’t be given them from ' +
          'another app this way. A repeating to-do goes to Reminders once, and Orbit makes the next one.',
      },
    ]);
  }

  public async listRemoteLists(_request: ListRemoteListsRequest): Promise<ReadonlyArray<RemoteTodoList>> {
    return Promise.resolve(this.remoteLists);
  }

  public async linkList(request: LinkTodoListRequest): Promise<TodoList> {
    const list: TodoList = this.list(request.listId);
    if (list.link !== undefined) {
      throw new Error('The list is already linked.');
    }
    const now: string = new Date().toISOString();
    const remote: RemoteTodoList | undefined = this.remoteLists.find(
      (candidate: RemoteTodoList): boolean => candidate.id === request.remoteListId,
    );
    const linked: TodoList = {
      ...list,
      link: {
        service: request.service,
        accountId: request.accountId,
        remoteListId: remote?.id ?? `remote-${list.id}`,
        remoteListName: remote?.name ?? list.name,
        linkedAt: now,
        lastSyncedAt: now,
      },
    };
    this.replaceList(linked);
    return Promise.resolve(linked);
  }

  public async unlinkList(request: TodoListRequest): Promise<TodoList> {
    const unlinked: TodoList = { ...this.list(request.listId), link: undefined };
    this.replaceList(unlinked);
    return Promise.resolve(unlinked);
  }

  public async syncList(request: TodoListRequest): Promise<TodoSyncResult> {
    const list: TodoList = this.list(request.listId);
    const syncedAt: string = new Date().toISOString();
    if (list.link !== undefined) {
      this.replaceList({ ...list, link: { ...list.link, lastSyncedAt: syncedAt, lastError: undefined } });
    }
    return Promise.resolve({ listId: list.id, pulled: 0, pushed: 0, deleted: 0, syncedAt });
  }

  public async moveList(request: MoveTodoListRequest): Promise<TodoList> {
    await this.unlinkList({ listId: request.listId });
    return this.linkList({ listId: request.listId, service: request.service, accountId: request.accountId });
  }

  public async importRemoteList(request: ImportRemoteListRequest): Promise<TodoList> {
    const remote: RemoteTodoList | undefined = this.remoteLists.find(
      (candidate: RemoteTodoList): boolean => candidate.id === request.remoteListId,
    );
    const list: TodoList = await this.createList({ name: remote?.name ?? 'Imported' });
    return this.linkList({ ...request, listId: list.id });
  }

  public async exportTodos(request: ExportTodosRequest): Promise<ExportTodosResult> {
    this.lastExport = request;
    const extension: string = request.format === TodoFileFormat.Markdown ? 'md' : request.format;
    return Promise.resolve({ isSaved: true, fileName: `Orbit to-dos.${extension}` });
  }

  public async importTodos(_request: ImportTodosRequest): Promise<ImportTodosResult> {
    if (this.nextImport.length === 0) {
      return { isImported: false, listCount: 0, todoCount: 0 };
    }
    const list: TodoList = await this.createList({ name: 'Imported' });
    for (const draft of this.nextImport) {
      this.todos.push(this.fromDraft(list.id, draft));
    }
    this.changed();
    return { isImported: true, listCount: 1, todoCount: this.nextImport.length };
  }

  /** A to-do as the preview holds it, for tests. */
  public peek(todoId: TodoId): Todo | undefined {
    return this.todos.find((todo: Todo): boolean => todo.id === todoId);
  }

  /** How often the quick-add window was opened and closed, for tests. */
  public readonly quickAddShown: Array<boolean> = [];

  public async showQuickAdd(): Promise<boolean> {
    this.quickAddShown.push(true);
    return Promise.resolve(true);
  }

  public async closeQuickAdd(): Promise<boolean> {
    this.quickAddShown.push(false);
    return Promise.resolve(true);
  }

  public async getQuickAddShortcut(): Promise<QuickAddShortcutState> {
    return Promise.resolve(this.quickAddShortcut);
  }

  public async setQuickAddShortcut(request: SetQuickAddShortcutRequest): Promise<QuickAddShortcutState> {
    this.quickAddShortcut = { shortcut: request.shortcut, isActive: request.shortcut !== '' };
    return Promise.resolve(this.quickAddShortcut);
  }

  public async getReminderSettings(): Promise<TodoReminderSettings> {
    return Promise.resolve(this.reminderSettings);
  }

  public async updateReminderSettings(settings: TodoReminderSettings): Promise<TodoReminderSettings> {
    this.reminderSettings = settings;
    return Promise.resolve(settings);
  }

  public onChanged(listener: TodosChangedListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private attachmentOf(request: TodoAttachmentRequest): TodoAttachment | undefined {
    return (this.attachments.get(request.todoId) ?? []).find(
      (attachment: TodoAttachment): boolean => attachment.id === request.attachmentId,
    );
  }

  private overview(): TodosOverview {
    return {
      lists: [...this.lists]
        .sort((first: TodoList, second: TodoList): number => first.order - second.order)
        .map((list: TodoList): TodoListSummary => ({
          ...list,
          openCount: this.todos.filter((todo: Todo): boolean => todo.listId === list.id && isTodoOpen(todo)).length,
        })),
      sections: [...this.sections].sort(
        (first: TodoSection, second: TodoSection): number => first.order - second.order,
      ),
      counts: countSmartLists(this.todos, this.today()),
      tags: [
        ...new Set<string>(this.todos.filter(isTodoOpen).flatMap((todo: Todo): ReadonlyArray<string> => todo.tags)),
      ].sort(),
    };
  }

  private fromDraft(listId: TodoListId, draft: TodoDraft): Todo {
    const now: string = new Date().toISOString();
    const order: number = this.todos
      .filter((todo: Todo): boolean => todo.listId === listId)
      .reduce((top: number, todo: Todo): number => Math.max(top, todo.order + 1), 0);
    return {
      id: createTodoId(),
      listId,
      title: draft.title.trim(),
      notes: draft.notes ?? '',
      due: draft.due,
      startDate: draft.startDate,
      reminderAt:
        draft.reminderAt === undefined
          ? defaultReminderAt(draft.due, this.reminderSettings)
          : (draft.reminderAt ?? undefined),
      repeat: draft.repeat,
      priority: draft.priority ?? TodoPriority.None,
      isFlagged: draft.isFlagged ?? false,
      completedAt: draft.completedAt,
      isArchived: false,
      order,
      steps: (draft.steps ?? []).map((step: TodoStepDraft): TodoStep => ({
        id: createTodoStepId(),
        title: step.title,
        isCompleted: step.isCompleted ?? false,
      })),
      tags: [...(draft.tags ?? [])],
      ...(draft.source === undefined ? {} : { source: draft.source }),
      createdAt: now,
      updatedAt: now,
    };
  }

  private list(listId: TodoListId): TodoList {
    const list: TodoList | undefined = this.lists.find((candidate: TodoList): boolean => candidate.id === listId);
    if (list === undefined) {
      throw new Error(`There is no to-do list ${listId}.`);
    }
    return list;
  }

  private todo(todoId: TodoId): Todo {
    const todo: Todo | undefined = this.todos.find((candidate: Todo): boolean => candidate.id === todoId);
    if (todo === undefined) {
      throw new Error(`There is no to-do ${todoId}.`);
    }
    return todo;
  }

  private replaceList(list: TodoList): void {
    this.lists = this.lists.map((candidate: TodoList): TodoList => (candidate.id === list.id ? list : candidate));
    this.changed();
  }

  private replaceTodo(todo: Todo): void {
    this.todos = this.todos.map((candidate: Todo): Todo => (candidate.id === todo.id ? todo : candidate));
    this.changed();
  }

  private today(): string {
    return localDateOf(new Date());
  }

  private changed(): void {
    for (const listener of this.listeners) {
      listener({ changedAt: new Date().toISOString() });
    }
  }

  private addSamples(): void {
    const today: string = this.today();
    const now: string = new Date().toISOString();
    const sample: (name: string, colour: TodoListColour, icon: string) => TodoList = (
      name: string,
      colour: TodoListColour,
      icon: string,
    ): TodoList => {
      const list: TodoList = {
        id: createTodoListId(),
        name,
        colour,
        icon,
        order: this.lists.length,
        createdAt: now,
        updatedAt: now,
      };
      this.lists.push(list);
      return list;
    };
    const home: TodoList = sample('To-dos', TodoListColour.Blue, 'checkbox');
    const shopping: TodoList = sample('Shopping', TodoListColour.Green, 'shopping-cart');
    const work: TodoList = sample('Work', TodoListColour.Violet, 'briefcase');
    this.lists = this.lists.map((list: TodoList): TodoList =>
      list.id === shopping.id
        ? {
            ...list,
            link: {
              service: TodoSyncService.MicrosoftTodo,
              accountId: previewAccount,
              remoteListId: 'remote-tasks',
              remoteListName: 'Shopping',
              linkedAt: now,
              lastSyncedAt: now,
            },
          }
        : list,
    );
    const drafts: ReadonlyArray<[TodoList, TodoDraft]> = [
      [
        home,
        {
          title: 'Call the dentist',
          due: { date: today, time: '17:00' },
          priority: TodoPriority.High,
          tags: ['health'],
        },
      ],
      [
        home,
        {
          title: 'Bins out',
          due: { date: addDays(today, 1) },
          repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday, Weekday.Thursday] },
        },
      ],
      [
        home,
        {
          title: 'Renew passport',
          notes: 'Photos from the booth at the station.',
          due: { date: addDays(today, 12) },
          isFlagged: true,
          steps: [{ title: 'Get photos', isCompleted: true }, { title: 'Fill in the form' }, { title: 'Post it' }],
        },
      ],
      [home, { title: 'Pay council tax', due: { date: addDays(today, -1) }, tags: ['money'] }],
      [shopping, { title: 'Oat milk', tags: ['dairy'] }],
      [shopping, { title: 'Bread' }],
      [shopping, { title: 'Coffee beans', completedAt: now }],
      [work, { title: 'Write the quarterly report', due: { date: addDays(today, 3) }, priority: TodoPriority.Medium }],
      [work, { title: 'Book the team lunch', isFlagged: true }],
    ];
    for (const [list, draft] of drafts) {
      this.todos.push(this.fromDraft(list.id, draft));
    }
  }
}
