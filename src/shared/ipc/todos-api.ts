import type { DeleteTodoListRequest } from '../todos/delete-todo-list-request';
import type { TodoReminderSettings } from '../todos/todo-reminder-settings';
import type { CompleteTodoRequest } from '../todos/complete-todo-request';
import type { CompleteTodoResult } from '../todos/complete-todo-result';
import type { CreateTodoListRequest } from '../todos/create-todo-list-request';
import type { CreateTodoRequest } from '../todos/create-todo-request';
import type { ExportTodosRequest } from '../todos/export-todos-request';
import type { ExportTodosResult } from '../todos/export-todos-result';
import type { ImportRemoteListRequest } from '../todos/import-remote-list-request';
import type { ImportTodosRequest } from '../todos/import-todos-request';
import type { ImportTodosResult } from '../todos/import-todos-result';
import type { LinkTodoListRequest } from '../todos/link-todo-list-request';
import type { ListRemoteListsRequest } from '../todos/list-remote-lists-request';
import type { MoveTodoListRequest } from '../todos/move-todo-list-request';
import type { RemoteTodoList } from '../todos/remote-todo-list';
import type { ReorderTodoListsRequest } from '../todos/reorder-todo-lists-request';
import type { RenameTodoTagRequest } from '../todos/rename-todo-tag-request';
import type { CreateTodoSectionRequest } from '../todos/create-todo-section-request';
import type { ReorderTodoSectionsRequest } from '../todos/reorder-todo-sections-request';
import type { TodoSection } from '../todos/todo-section';
import type { TodoSectionRequest } from '../todos/todo-section-request';
import type { UpdateTodoSectionRequest } from '../todos/update-todo-section-request';
import type { ReorderTodosRequest } from '../todos/reorder-todos-request';
import type { Todo } from '../todos/todo';
import type { TodoLinkServiceInfo } from '../todos/todo-link-service-info';
import type { TodoList } from '../todos/todo-list';
import type { TodoListRequest } from '../todos/todo-list-request';
import type { TodoQuery } from '../todos/todo-query';
import type { TodoRequest } from '../todos/todo-request';
import type { TodoSyncResult } from '../todos/todo-sync-result';
import type { TodoTagRequest } from '../todos/todo-tag-request';
import type { TodosOverview } from '../todos/todos-overview';
import type { UpdateTodoListRequest } from '../todos/update-todo-list-request';
import type { UpdateTodoRequest } from '../todos/update-todo-request';
import type { TodosChangedListener } from '../todos/todos-changed-listener';
import type { QuickAddShortcutState } from '../todos/quick-add-shortcut-state';
import type { SetQuickAddShortcutRequest } from '../todos/set-quick-add-shortcut-request';
import type { AddTodoAttachmentRequest } from '../todos/add-todo-attachment-request';
import type { OpenTodoAttachmentRequest } from '../todos/open-todo-attachment-request';
import type { TodoAttachment } from '../todos/todo-attachment';
import type { TodoAttachmentRequest } from '../todos/todo-attachment-request';
import type { OpenNoteAttachmentResult } from '../notes/open-note-attachment-result';
import type { Unsubscribe } from './unsubscribe';

/**
 * Orbit's own to-do lists, their links to outside services, and export and import.
 */
export interface TodosApi {
  /** Reads the sidebar: every list with its open count, the smart lists’ counts and the tags in use. */
  getOverview(): Promise<TodosOverview>;
  /** Lists the to-dos of a list or smart list, optionally searched. */
  listTodos(request: TodoQuery): Promise<ReadonlyArray<Todo>>;
  /** Adds a list. */
  createList(request: CreateTodoListRequest): Promise<TodoList>;
  /** Renames a list or changes its colour or icon. */
  updateList(request: UpdateTodoListRequest): Promise<TodoList>;
  /** Deletes a list and its to-dos from Orbit. */
  deleteList(request: DeleteTodoListRequest): Promise<TodosOverview>;
  /** Puts the lists in a new order. */
  reorderLists(request: ReorderTodoListsRequest): Promise<TodosOverview>;
  /** Adds a to-do to a list. */
  createTodo(request: CreateTodoRequest): Promise<Todo>;
  /** Changes a to-do. */
  updateTodo(request: UpdateTodoRequest): Promise<Todo>;
  /** Marks a to-do done (making the next one when it repeats), or open again. */
  completeTodo(request: CompleteTodoRequest): Promise<CompleteTodoResult>;
  /** Deletes a to-do. */
  deleteTodo(request: TodoRequest): Promise<TodosOverview>;
  /** Puts a list’s to-dos in a new order. */
  reorderTodos(request: ReorderTodosRequest): Promise<TodosOverview>;
  /** Renames a tag on every to-do that has it. */
  renameTag(request: RenameTodoTagRequest): Promise<TodosOverview>;
  /** Takes a tag off every to-do that has it. */
  deleteTag(request: TodoTagRequest): Promise<TodosOverview>;
  /** Adds a section at the end of a list. */
  createSection(request: CreateTodoSectionRequest): Promise<TodoSection>;
  /** Renames a section, or folds or unfolds it. */
  updateSection(request: UpdateTodoSectionRequest): Promise<TodoSection>;
  /** Deletes a section; its to-dos stay in the list. */
  deleteSection(request: TodoSectionRequest): Promise<TodosOverview>;
  /** Puts a list's sections in a new order. */
  reorderSections(request: ReorderTodoSectionsRequest): Promise<TodosOverview>;
  /** Opens the email or web page a to-do was made from; answers whether it could. */
  openSource(request: TodoRequest): Promise<boolean>;
  /** Lists the files attached to a to-do. */
  listAttachments(request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>>;
  /** Attaches files the user chooses in the file chooser; answers the to-do's files. */
  chooseAttachments(request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>>;
  /** Attaches a file dropped on the to-do; answers the to-do's files. */
  addAttachment(request: AddTodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>>;
  /** Takes a file off a to-do; answers the files left. */
  removeAttachment(request: TodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>>;
  /** Opens a to-do's file in its default app, or answers the risk to confirm first. */
  openAttachment(request: OpenTodoAttachmentRequest): Promise<OpenNoteAttachmentResult>;
  /** Saves a copy of a to-do's file where the user chooses; answers whether it was saved. */
  saveAttachmentAs(request: TodoAttachmentRequest): Promise<boolean>;
  /** Opens the small quick-add window over whatever is in front. */
  showQuickAdd(): Promise<boolean>;
  /** Closes the quick-add window (from inside it). */
  closeQuickAdd(): Promise<boolean>;
  /** Reads the shortcut that opens quick add over any app. */
  getQuickAddShortcut(): Promise<QuickAddShortcutState>;
  /** Changes or turns off (`''`) that shortcut. */
  setQuickAddShortcut(request: SetQuickAddShortcutRequest): Promise<QuickAddShortcutState>;
  /** Lists the services a list can be linked to, and whether each can be used now. */
  getLinkServices(): Promise<ReadonlyArray<TodoLinkServiceInfo>>;
  /** Lists the lists a service has, to link to or import. */
  listRemoteLists(request: ListRemoteListsRequest): Promise<ReadonlyArray<RemoteTodoList>>;
  /** Links a list to one outside service and syncs it. */
  linkList(request: LinkTodoListRequest): Promise<TodoList>;
  /** Unlinks a list; Orbit keeps every to-do. */
  unlinkList(request: TodoListRequest): Promise<TodoList>;
  /** Syncs a linked list now. */
  syncList(request: TodoListRequest): Promise<TodoSyncResult>;
  /** Moves a list from one service to another. */
  moveList(request: MoveTodoListRequest): Promise<TodoList>;
  /** Copies a service’s list into a new Orbit list linked to it. */
  importRemoteList(request: ImportRemoteListRequest): Promise<TodoList>;
  /** Saves to-dos to a file the user picks. */
  exportTodos(request: ExportTodosRequest): Promise<ExportTodosResult>;
  /** Reads to-dos from a file the user picks, into new lists. */
  importTodos(request: ImportTodosRequest): Promise<ImportTodosResult>;
  /** Reads the reminders to-dos get by default. */
  getReminderSettings(): Promise<TodoReminderSettings>;
  /** Changes the reminders new to-dos get by default. */
  updateReminderSettings(settings: TodoReminderSettings): Promise<TodoReminderSettings>;
  /** Listens for changes made elsewhere (agents, syncs, reminders, other windows). */
  onChanged(listener: TodosChangedListener): Unsubscribe;
}
