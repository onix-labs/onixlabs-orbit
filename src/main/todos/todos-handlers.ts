import type { DeleteTodoListRequest } from '@shared/todos/delete-todo-list-request';
import { completeTodoTodosContract } from '@shared/ipc/contracts/complete-todo-todos-contract';
import { createListTodosContract } from '@shared/ipc/contracts/create-list-todos-contract';
import { createTodoTodosContract } from '@shared/ipc/contracts/create-todo-todos-contract';
import { deleteListTodosContract } from '@shared/ipc/contracts/delete-list-todos-contract';
import { deleteTodoTodosContract } from '@shared/ipc/contracts/delete-todo-todos-contract';
import { exportTodosContract } from '@shared/ipc/contracts/export-todos-contract';
import { getLinkServicesTodosContract } from '@shared/ipc/contracts/get-link-services-todos-contract';
import { getOverviewTodosContract } from '@shared/ipc/contracts/get-overview-todos-contract';
import { importRemoteListTodosContract } from '@shared/ipc/contracts/import-remote-list-todos-contract';
import { importTodosContract } from '@shared/ipc/contracts/import-todos-contract';
import { linkListTodosContract } from '@shared/ipc/contracts/link-list-todos-contract';
import { listRemoteListsTodosContract } from '@shared/ipc/contracts/list-remote-lists-todos-contract';
import { listTodosTodosContract } from '@shared/ipc/contracts/list-todos-todos-contract';
import { moveListTodosContract } from '@shared/ipc/contracts/move-list-todos-contract';
import { openSourceTodosContract } from '@shared/ipc/contracts/open-source-todos-contract';
import { reorderListsTodosContract } from '@shared/ipc/contracts/reorder-lists-todos-contract';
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
import { syncListTodosContract } from '@shared/ipc/contracts/sync-list-todos-contract';
import { unlinkListTodosContract } from '@shared/ipc/contracts/unlink-list-todos-contract';
import { updateListTodosContract } from '@shared/ipc/contracts/update-list-todos-contract';
import { updateTodoTodosContract } from '@shared/ipc/contracts/update-todo-todos-contract';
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

import type { IpcRegistry } from '../ipc/ipc-registry';
import type { TodoTransfer } from './files/todo-transfer';
import type { TodoSyncEngine } from './sync/todo-sync-engine';
import type { TodoService } from './todo-service';
import type { TodoSourceOpener } from './todo-source-opener';

/**
 * Answers the to-dos part's requests.
 */
export class TodosHandlers {
  public constructor(
    private readonly todos: TodoService,
    private readonly sync: TodoSyncEngine,
    private readonly transfer: TodoTransfer,
    private readonly sources: TodoSourceOpener,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(getOverviewTodosContract, async (): Promise<TodosOverview> => this.todos.overview());
    registry.handle(listTodosTodosContract, async (query: TodoQuery): Promise<ReadonlyArray<Todo>> =>
      this.todos.listTodos(query),
    );
    registry.handle(createListTodosContract, async (request: CreateTodoListRequest): Promise<TodoList> =>
      this.todos.createList(request),
    );
    registry.handle(updateListTodosContract, async (request: UpdateTodoListRequest): Promise<TodoList> =>
      this.todos.updateList(request),
    );
    registry.handle(deleteListTodosContract, async (request: DeleteTodoListRequest): Promise<TodosOverview> => {
      if (request.alsoAtService === true) {
        await this.sync.deleteAtService(request.listId);
      }
      await this.todos.deleteList(request.listId);
      return this.todos.overview();
    });
    registry.handle(reorderListsTodosContract, async (request: ReorderTodoListsRequest): Promise<TodosOverview> => {
      await this.todos.reorderLists(request.listIds);
      return this.todos.overview();
    });
    registry.handle(createTodoTodosContract, async (request: CreateTodoRequest): Promise<Todo> =>
      this.todos.createTodo(request.listId, request.todo),
    );
    registry.handle(updateTodoTodosContract, async (request: UpdateTodoRequest): Promise<Todo> =>
      this.todos.updateTodo(request.todoId, request.changes),
    );
    registry.handle(completeTodoTodosContract, async (request: CompleteTodoRequest): Promise<CompleteTodoResult> =>
      this.todos.completeTodo(request.todoId, request.isCompleted),
    );
    registry.handle(deleteTodoTodosContract, async (request: TodoRequest): Promise<TodosOverview> => {
      await this.todos.deleteTodo(request.todoId);
      return this.todos.overview();
    });
    registry.handle(openSourceTodosContract, async (request: TodoRequest): Promise<boolean> =>
      this.sources.open((await this.todos.getTodo(request.todoId)).source),
    );
    registry.handle(reorderTodosTodosContract, async (request: ReorderTodosRequest): Promise<TodosOverview> => {
      await this.todos.reorderTodos(request.todoIds);
      return this.todos.overview();
    });
    registry.handle(renameTagTodosContract, async (request: RenameTodoTagRequest): Promise<TodosOverview> => {
      await this.todos.renameTag(request.from, request.to);
      return this.todos.overview();
    });
    registry.handle(deleteTagTodosContract, async (request: TodoTagRequest): Promise<TodosOverview> => {
      await this.todos.deleteTag(request.tag);
      return this.todos.overview();
    });
    registry.handle(createSectionTodosContract, async (request: CreateTodoSectionRequest): Promise<TodoSection> =>
      this.todos.createSection(request.listId, request.name),
    );
    registry.handle(updateSectionTodosContract, async (request: UpdateTodoSectionRequest): Promise<TodoSection> =>
      this.todos.updateSection(request),
    );
    registry.handle(deleteSectionTodosContract, async (request: TodoSectionRequest): Promise<TodosOverview> => {
      await this.todos.deleteSection(request.sectionId);
      return this.todos.overview();
    });
    registry.handle(
      reorderSectionsTodosContract,
      async (request: ReorderTodoSectionsRequest): Promise<TodosOverview> => {
        await this.todos.reorderSections(request.sectionIds);
        return this.todos.overview();
      },
    );
    registry.handle(getLinkServicesTodosContract, async (): Promise<ReadonlyArray<TodoLinkServiceInfo>> =>
      this.sync.describeServices(),
    );
    registry.handle(
      listRemoteListsTodosContract,
      async (request: ListRemoteListsRequest): Promise<ReadonlyArray<RemoteTodoList>> =>
        this.sync.listRemoteLists(request.service, request.accountId),
    );
    registry.handle(linkListTodosContract, async (request: LinkTodoListRequest): Promise<TodoList> =>
      this.sync.link(request),
    );
    registry.handle(unlinkListTodosContract, async (request: TodoListRequest): Promise<TodoList> =>
      this.sync.unlink(request.listId),
    );
    registry.handle(syncListTodosContract, async (request: TodoListRequest): Promise<TodoSyncResult> =>
      this.sync.sync(request.listId),
    );
    registry.handle(moveListTodosContract, async (request: MoveTodoListRequest): Promise<TodoList> =>
      this.sync.move(request),
    );
    registry.handle(importRemoteListTodosContract, async (request: ImportRemoteListRequest): Promise<TodoList> =>
      this.sync.importRemote(request),
    );
    registry.handle(exportTodosContract, async (request: ExportTodosRequest): Promise<ExportTodosResult> =>
      this.transfer.export(request),
    );
    registry.handle(importTodosContract, async (request: ImportTodosRequest): Promise<ImportTodosResult> =>
      this.transfer.import(request),
    );
  }
}
