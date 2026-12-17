import type { DeleteTodoListRequest } from '@shared/todos/delete-todo-list-request';
import { getReminderSettingsTodosContract } from '@shared/ipc/contracts/get-reminder-settings-todos-contract';
import { updateReminderSettingsTodosContract } from '@shared/ipc/contracts/update-reminder-settings-todos-contract';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { getOverviewTodosContract } from '@shared/ipc/contracts/get-overview-todos-contract';
import { listTodosTodosContract } from '@shared/ipc/contracts/list-todos-todos-contract';
import { createListTodosContract } from '@shared/ipc/contracts/create-list-todos-contract';
import { updateListTodosContract } from '@shared/ipc/contracts/update-list-todos-contract';
import { deleteListTodosContract } from '@shared/ipc/contracts/delete-list-todos-contract';
import { reorderListsTodosContract } from '@shared/ipc/contracts/reorder-lists-todos-contract';
import { createTodoTodosContract } from '@shared/ipc/contracts/create-todo-todos-contract';
import { updateTodoTodosContract } from '@shared/ipc/contracts/update-todo-todos-contract';
import { completeTodoTodosContract } from '@shared/ipc/contracts/complete-todo-todos-contract';
import { deleteTodoTodosContract } from '@shared/ipc/contracts/delete-todo-todos-contract';
import { openSourceTodosContract } from '@shared/ipc/contracts/open-source-todos-contract';
import { listAttachmentsTodosContract } from '@shared/ipc/contracts/list-attachments-todos-contract';
import { chooseAttachmentsTodosContract } from '@shared/ipc/contracts/choose-attachments-todos-contract';
import { addAttachmentTodosContract } from '@shared/ipc/contracts/add-attachment-todos-contract';
import { removeAttachmentTodosContract } from '@shared/ipc/contracts/remove-attachment-todos-contract';
import { openAttachmentTodosContract } from '@shared/ipc/contracts/open-attachment-todos-contract';
import { saveAttachmentAsTodosContract } from '@shared/ipc/contracts/save-attachment-as-todos-contract';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';
import type { AddTodoAttachmentRequest } from '@shared/todos/add-todo-attachment-request';
import type { OpenTodoAttachmentRequest } from '@shared/todos/open-todo-attachment-request';
import type { TodoAttachment } from '@shared/todos/todo-attachment';
import type { TodoAttachmentRequest } from '@shared/todos/todo-attachment-request';
import { showQuickAddTodosContract } from '@shared/ipc/contracts/show-quick-add-todos-contract';
import { closeQuickAddTodosContract } from '@shared/ipc/contracts/close-quick-add-todos-contract';
import { getQuickAddShortcutTodosContract } from '@shared/ipc/contracts/get-quick-add-shortcut-todos-contract';
import { setQuickAddShortcutTodosContract } from '@shared/ipc/contracts/set-quick-add-shortcut-todos-contract';
import type { QuickAddShortcutState } from '@shared/todos/quick-add-shortcut-state';
import type { SetQuickAddShortcutRequest } from '@shared/todos/set-quick-add-shortcut-request';
import { reorderTodosTodosContract } from '@shared/ipc/contracts/reorder-todos-todos-contract';
import { renameTagTodosContract } from '@shared/ipc/contracts/rename-tag-todos-contract';
import { deleteTagTodosContract } from '@shared/ipc/contracts/delete-tag-todos-contract';
import { createSectionTodosContract } from '@shared/ipc/contracts/create-section-todos-contract';
import { deleteSectionTodosContract } from '@shared/ipc/contracts/delete-section-todos-contract';
import { reorderSectionsTodosContract } from '@shared/ipc/contracts/reorder-sections-todos-contract';
import { updateSectionTodosContract } from '@shared/ipc/contracts/update-section-todos-contract';
import type { CreateTodoSectionRequest } from '@shared/todos/create-todo-section-request';
import type { ReorderTodoSectionsRequest } from '@shared/todos/reorder-todo-sections-request';
import type { TodoSection } from '@shared/todos/todo-section';
import type { TodoSectionRequest } from '@shared/todos/todo-section-request';
import type { UpdateTodoSectionRequest } from '@shared/todos/update-todo-section-request';
import { getLinkServicesTodosContract } from '@shared/ipc/contracts/get-link-services-todos-contract';
import { listRemoteListsTodosContract } from '@shared/ipc/contracts/list-remote-lists-todos-contract';
import { linkListTodosContract } from '@shared/ipc/contracts/link-list-todos-contract';
import { unlinkListTodosContract } from '@shared/ipc/contracts/unlink-list-todos-contract';
import { syncListTodosContract } from '@shared/ipc/contracts/sync-list-todos-contract';
import { moveListTodosContract } from '@shared/ipc/contracts/move-list-todos-contract';
import { importRemoteListTodosContract } from '@shared/ipc/contracts/import-remote-list-todos-contract';
import { exportTodosContract } from '@shared/ipc/contracts/export-todos-contract';
import { importTodosContract } from '@shared/ipc/contracts/import-todos-contract';
import { todosChangedContract } from '@shared/ipc/contracts/todos-changed-contract';
import type { EmptyRequest } from '@shared/ipc/empty-request';
import type { TodosApi } from '@shared/ipc/todos-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';
import type { CompleteTodoRequest } from '@shared/todos/complete-todo-request';
import type { CompleteTodoResult } from '@shared/todos/complete-todo-result';
import type { CreateTodoListRequest } from '@shared/todos/create-todo-list-request';
import type { CreateTodoRequest } from '@shared/todos/create-todo-request';
import type { ExportTodosRequest } from '@shared/todos/export-todos-request';
import type { ExportTodosResult } from '@shared/todos/export-todos-result';
import type { ImportRemoteListRequest } from '@shared/todos/import-remote-list-request';
import type { ImportTodosRequest } from '@shared/todos/import-todos-request';
import type { ImportTodosResult } from '@shared/todos/import-todos-result';
import type { LinkTodoListRequest } from '@shared/todos/link-todo-list-request';
import type { ListRemoteListsRequest } from '@shared/todos/list-remote-lists-request';
import type { MoveTodoListRequest } from '@shared/todos/move-todo-list-request';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { ReorderTodoListsRequest } from '@shared/todos/reorder-todo-lists-request';
import type { ReorderTodosRequest } from '@shared/todos/reorder-todos-request';
import type { RenameTodoTagRequest } from '@shared/todos/rename-todo-tag-request';
import type { TodoTagRequest } from '@shared/todos/todo-tag-request';
import type { Todo } from '@shared/todos/todo';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListRequest } from '@shared/todos/todo-list-request';
import type { TodoQuery } from '@shared/todos/todo-query';
import type { TodoRequest } from '@shared/todos/todo-request';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import type { TodosOverview } from '@shared/todos/todos-overview';
import type { UpdateTodoListRequest } from '@shared/todos/update-todo-list-request';
import type { UpdateTodoRequest } from '@shared/todos/update-todo-request';
import type { TodosChanged } from '@shared/todos/todos-changed';
import type { TodosChangedListener } from '@shared/todos/todos-changed-listener';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the to-dos part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createTodosApi(port: IpcRendererPort): TodosApi {
  const getOverviewInvoker: Invoker<EmptyRequest, TodosOverview> = createInvoker(port, getOverviewTodosContract);
  const listTodosInvoker: Invoker<TodoQuery, ReadonlyArray<Todo>> = createInvoker(port, listTodosTodosContract);
  const createListInvoker: Invoker<CreateTodoListRequest, TodoList> = createInvoker(port, createListTodosContract);
  const updateListInvoker: Invoker<UpdateTodoListRequest, TodoList> = createInvoker(port, updateListTodosContract);
  const deleteListInvoker: Invoker<DeleteTodoListRequest, TodosOverview> = createInvoker(port, deleteListTodosContract);
  const reorderListsInvoker: Invoker<ReorderTodoListsRequest, TodosOverview> = createInvoker(
    port,
    reorderListsTodosContract,
  );
  const createTodoInvoker: Invoker<CreateTodoRequest, Todo> = createInvoker(port, createTodoTodosContract);
  const updateTodoInvoker: Invoker<UpdateTodoRequest, Todo> = createInvoker(port, updateTodoTodosContract);
  const completeTodoInvoker: Invoker<CompleteTodoRequest, CompleteTodoResult> = createInvoker(
    port,
    completeTodoTodosContract,
  );
  const deleteTodoInvoker: Invoker<TodoRequest, TodosOverview> = createInvoker(port, deleteTodoTodosContract);
  const openSourceInvoker: Invoker<TodoRequest, boolean> = createInvoker(port, openSourceTodosContract);
  const listAttachmentsInvoker: Invoker<TodoRequest, ReadonlyArray<TodoAttachment>> = createInvoker(
    port,
    listAttachmentsTodosContract,
  );
  const chooseAttachmentsInvoker: Invoker<TodoRequest, ReadonlyArray<TodoAttachment>> = createInvoker(
    port,
    chooseAttachmentsTodosContract,
  );
  const addAttachmentInvoker: Invoker<AddTodoAttachmentRequest, ReadonlyArray<TodoAttachment>> = createInvoker(
    port,
    addAttachmentTodosContract,
  );
  const removeAttachmentInvoker: Invoker<TodoAttachmentRequest, ReadonlyArray<TodoAttachment>> = createInvoker(
    port,
    removeAttachmentTodosContract,
  );
  const openAttachmentInvoker: Invoker<OpenTodoAttachmentRequest, OpenNoteAttachmentResult> = createInvoker(
    port,
    openAttachmentTodosContract,
  );
  const saveAttachmentAsInvoker: Invoker<TodoAttachmentRequest, boolean> = createInvoker(
    port,
    saveAttachmentAsTodosContract,
  );
  const showQuickAddInvoker: Invoker<undefined, boolean> = createInvoker(port, showQuickAddTodosContract);
  const closeQuickAddInvoker: Invoker<undefined, boolean> = createInvoker(port, closeQuickAddTodosContract);
  const getQuickAddShortcutInvoker: Invoker<undefined, QuickAddShortcutState> = createInvoker(
    port,
    getQuickAddShortcutTodosContract,
  );
  const setQuickAddShortcutInvoker: Invoker<SetQuickAddShortcutRequest, QuickAddShortcutState> = createInvoker(
    port,
    setQuickAddShortcutTodosContract,
  );
  const reorderTodosInvoker: Invoker<ReorderTodosRequest, TodosOverview> = createInvoker(
    port,
    reorderTodosTodosContract,
  );
  const renameTagInvoker: Invoker<RenameTodoTagRequest, TodosOverview> = createInvoker(port, renameTagTodosContract);
  const deleteTagInvoker: Invoker<TodoTagRequest, TodosOverview> = createInvoker(port, deleteTagTodosContract);
  const createSectionInvoker: Invoker<CreateTodoSectionRequest, TodoSection> = createInvoker(
    port,
    createSectionTodosContract,
  );
  const updateSectionInvoker: Invoker<UpdateTodoSectionRequest, TodoSection> = createInvoker(
    port,
    updateSectionTodosContract,
  );
  const deleteSectionInvoker: Invoker<TodoSectionRequest, TodosOverview> = createInvoker(
    port,
    deleteSectionTodosContract,
  );
  const reorderSectionsInvoker: Invoker<ReorderTodoSectionsRequest, TodosOverview> = createInvoker(
    port,
    reorderSectionsTodosContract,
  );
  const getLinkServicesInvoker: Invoker<EmptyRequest, ReadonlyArray<TodoLinkServiceInfo>> = createInvoker(
    port,
    getLinkServicesTodosContract,
  );
  const listRemoteListsInvoker: Invoker<ListRemoteListsRequest, ReadonlyArray<RemoteTodoList>> = createInvoker(
    port,
    listRemoteListsTodosContract,
  );
  const linkListInvoker: Invoker<LinkTodoListRequest, TodoList> = createInvoker(port, linkListTodosContract);
  const unlinkListInvoker: Invoker<TodoListRequest, TodoList> = createInvoker(port, unlinkListTodosContract);
  const syncListInvoker: Invoker<TodoListRequest, TodoSyncResult> = createInvoker(port, syncListTodosContract);
  const moveListInvoker: Invoker<MoveTodoListRequest, TodoList> = createInvoker(port, moveListTodosContract);
  const importRemoteListInvoker: Invoker<ImportRemoteListRequest, TodoList> = createInvoker(
    port,
    importRemoteListTodosContract,
  );
  const exportTodosInvoker: Invoker<ExportTodosRequest, ExportTodosResult> = createInvoker(port, exportTodosContract);
  const importTodosInvoker: Invoker<ImportTodosRequest, ImportTodosResult> = createInvoker(port, importTodosContract);
  const onTodosChanged: Subscriber<TodosChanged> = createSubscriber(port, todosChangedContract);
  const getReminderSettingsInvoker: Invoker<undefined, TodoReminderSettings> = createInvoker(
    port,
    getReminderSettingsTodosContract,
  );
  const updateReminderSettingsInvoker: Invoker<TodoReminderSettings, TodoReminderSettings> = createInvoker(
    port,
    updateReminderSettingsTodosContract,
  );
  return {
    getOverview: async (): Promise<TodosOverview> => getOverviewInvoker(undefined),
    listTodos: async (request: TodoQuery): Promise<ReadonlyArray<Todo>> => listTodosInvoker(request),
    createList: async (request: CreateTodoListRequest): Promise<TodoList> => createListInvoker(request),
    updateList: async (request: UpdateTodoListRequest): Promise<TodoList> => updateListInvoker(request),
    deleteList: async (request: DeleteTodoListRequest): Promise<TodosOverview> => deleteListInvoker(request),
    reorderLists: async (request: ReorderTodoListsRequest): Promise<TodosOverview> => reorderListsInvoker(request),
    createTodo: async (request: CreateTodoRequest): Promise<Todo> => createTodoInvoker(request),
    updateTodo: async (request: UpdateTodoRequest): Promise<Todo> => updateTodoInvoker(request),
    completeTodo: async (request: CompleteTodoRequest): Promise<CompleteTodoResult> => completeTodoInvoker(request),
    deleteTodo: async (request: TodoRequest): Promise<TodosOverview> => deleteTodoInvoker(request),
    openSource: async (request: TodoRequest): Promise<boolean> => openSourceInvoker(request),
    listAttachments: async (request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>> =>
      listAttachmentsInvoker(request),
    chooseAttachments: async (request: TodoRequest): Promise<ReadonlyArray<TodoAttachment>> =>
      chooseAttachmentsInvoker(request),
    addAttachment: async (request: AddTodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> =>
      addAttachmentInvoker(request),
    removeAttachment: async (request: TodoAttachmentRequest): Promise<ReadonlyArray<TodoAttachment>> =>
      removeAttachmentInvoker(request),
    openAttachment: async (request: OpenTodoAttachmentRequest): Promise<OpenNoteAttachmentResult> =>
      openAttachmentInvoker(request),
    saveAttachmentAs: async (request: TodoAttachmentRequest): Promise<boolean> => saveAttachmentAsInvoker(request),
    showQuickAdd: async (): Promise<boolean> => showQuickAddInvoker(undefined),
    closeQuickAdd: async (): Promise<boolean> => closeQuickAddInvoker(undefined),
    getQuickAddShortcut: async (): Promise<QuickAddShortcutState> => getQuickAddShortcutInvoker(undefined),
    setQuickAddShortcut: async (request: SetQuickAddShortcutRequest): Promise<QuickAddShortcutState> =>
      setQuickAddShortcutInvoker(request),
    reorderTodos: async (request: ReorderTodosRequest): Promise<TodosOverview> => reorderTodosInvoker(request),
    renameTag: async (request: RenameTodoTagRequest): Promise<TodosOverview> => renameTagInvoker(request),
    deleteTag: async (request: TodoTagRequest): Promise<TodosOverview> => deleteTagInvoker(request),
    createSection: async (request: CreateTodoSectionRequest): Promise<TodoSection> => createSectionInvoker(request),
    updateSection: async (request: UpdateTodoSectionRequest): Promise<TodoSection> => updateSectionInvoker(request),
    deleteSection: async (request: TodoSectionRequest): Promise<TodosOverview> => deleteSectionInvoker(request),
    reorderSections: async (request: ReorderTodoSectionsRequest): Promise<TodosOverview> =>
      reorderSectionsInvoker(request),
    getLinkServices: async (): Promise<ReadonlyArray<TodoLinkServiceInfo>> => getLinkServicesInvoker(undefined),
    listRemoteLists: async (request: ListRemoteListsRequest): Promise<ReadonlyArray<RemoteTodoList>> =>
      listRemoteListsInvoker(request),
    linkList: async (request: LinkTodoListRequest): Promise<TodoList> => linkListInvoker(request),
    unlinkList: async (request: TodoListRequest): Promise<TodoList> => unlinkListInvoker(request),
    syncList: async (request: TodoListRequest): Promise<TodoSyncResult> => syncListInvoker(request),
    moveList: async (request: MoveTodoListRequest): Promise<TodoList> => moveListInvoker(request),
    importRemoteList: async (request: ImportRemoteListRequest): Promise<TodoList> => importRemoteListInvoker(request),
    exportTodos: async (request: ExportTodosRequest): Promise<ExportTodosResult> => exportTodosInvoker(request),
    importTodos: async (request: ImportTodosRequest): Promise<ImportTodosResult> => importTodosInvoker(request),
    onChanged: (listener: TodosChangedListener): Unsubscribe => onTodosChanged(listener),
    getReminderSettings: async (): Promise<TodoReminderSettings> => getReminderSettingsInvoker(undefined),
    updateReminderSettings: async (settings: TodoReminderSettings): Promise<TodoReminderSettings> =>
      updateReminderSettingsInvoker(settings),
  };
}
