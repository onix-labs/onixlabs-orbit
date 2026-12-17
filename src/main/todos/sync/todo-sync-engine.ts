import type { AccountId } from '@shared/accounts/account-id';
import { createTodoId } from '@shared/todos/create-todo-id';
import type { ImportRemoteListRequest } from '@shared/todos/import-remote-list-request';
import type { LinkTodoListRequest } from '@shared/todos/link-todo-list-request';
import type { MoveTodoListRequest } from '@shared/todos/move-todo-list-request';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { Todo } from '@shared/todos/todo';
import type { TodoId } from '@shared/todos/todo-id';
import type { TodoLinkAccount } from '@shared/todos/todo-link-account';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoSyncResult } from '@shared/todos/todo-sync-result';
import type { TodoSyncService } from '@shared/todos/todo-sync-service';

import type { Clock } from '../clock/clock';
import type { FieldTimes } from '../field-times';
import type { PendingTodoChange } from '../pending-todo-change';
import { sanitiseTodo } from '../sanitise-todo';
import type { StoredLink } from '../stored-link';
import { TodoField } from '../todo-field';
import { TodoListNotFoundError } from '../todo-list-not-found-error';
import type { TodoService } from '../todo-service';
import type { TodoStore } from '../todo-store';
import type { TodosChangedCallback } from '../todos-changed-callback';
import { matchSteps } from './match-steps';
import { mergeRemoteTodo } from './merge-remote-todo';
import { mergeWithBase } from './merge-with-base';
import { withRemoteField } from './with-remote-field';
import { syncBaseOf } from './sync-base-of';
import type { SyncBase } from './sync-base';
import type { MergedTodo } from './merged-todo';
import type { RemoteListTarget } from './remote-list-target';
import type { RemotePull } from './remote-pull';
import type { RemoteTodo } from './remote-todo';
import { RemoteTodoMissingError } from './remote-todo-missing-error';
import { TodoListAlreadyLinkedError } from './todo-list-already-linked-error';
import { TodoListNotLinkedError } from './todo-list-not-linked-error';
import type { TodoProviderAvailability } from './todo-provider-availability';
import type { TodoSyncProvider } from './todo-sync-provider';
import type { TodoSyncProviders } from './todo-sync-providers';
import { TodoSyncUnavailableError } from './todo-sync-unavailable-error';

/**
 * Links lists to outside services and keeps them in step. The rules:
 *
 * - Orbit's own copy is the one that always exists; a service is an optional mirror.
 * - A list links to one service at most, and a service list to one Orbit list at most.
 * - Each sync pulls the service's changes, merges them field by field (the last writer wins each
 *   field), then pushes Orbit's change log, sending only the fields Orbit changed.
 * - A to-do deleted at the service is deleted in Orbit too, the same for every service, unless
 *   Orbit changed it since the last sync: then the change wins and the to-do goes back to the
 *   service as a new one. So nothing typed in Orbit is lost to a deletion it never saw.
 */
export class TodoSyncEngine {
  private readonly running: Map<TodoListId, Promise<TodoSyncResult>> = new Map<TodoListId, Promise<TodoSyncResult>>();

  public constructor(
    private readonly store: TodoStore,
    private readonly todos: TodoService,
    private readonly providers: TodoSyncProviders,
    private readonly clock: Clock,
    private readonly changed: TodosChangedCallback,
  ) {}

  public async describeServices(): Promise<ReadonlyArray<TodoLinkServiceInfo>> {
    return Promise.all(
      this.providers.all().map(async (provider: TodoSyncProvider): Promise<TodoLinkServiceInfo> => {
        const availability: TodoProviderAvailability = await this.availabilityOf(provider);
        return {
          service: provider.service,
          label: provider.label,
          isAvailable: availability.isAvailable,
          isExperimental: provider.isExperimental,
          needsAccount: provider.needsAccount,
          accounts: availability.accounts,
          note: availability.note,
          limits: provider.limits,
        };
      }),
    );
  }

  public async listRemoteLists(
    service: TodoSyncService,
    accountId: AccountId | undefined,
  ): Promise<ReadonlyArray<RemoteTodoList>> {
    const provider: TodoSyncProvider = await this.usable(service, accountId);
    return provider.listRemoteLists(accountId);
  }

  /**
   * Links a list, then syncs it at once. A failed first sync leaves the link in place with its
   * error showing, to try again.
   * @throws TodoListAlreadyLinkedError when the list, or the service's list, is already linked.
   */
  public async link(request: LinkTodoListRequest): Promise<TodoList> {
    const list: TodoList = await this.getList(request.listId);
    if (list.link !== undefined) {
      throw new TodoListAlreadyLinkedError(
        `"${list.name}" is already linked to ${this.providers.find(list.link.service)?.label ?? list.link.service}. Unlink it, or move it, first.`,
      );
    }
    const provider: TodoSyncProvider = await this.usable(request.service, request.accountId);
    const remote: RemoteTodoList = await this.remoteListFor(provider, request, list.name);
    if ((await this.store.findLinkedList(provider.service, remote.id)) !== undefined) {
      throw new TodoListAlreadyLinkedError(
        `${provider.label}'s list "${remote.name}" is already linked to another Orbit list.`,
      );
    }
    await this.store.saveLink(list.id, {
      service: provider.service,
      accountId: request.accountId,
      remoteListId: remote.id,
      remoteListName: remote.name,
      linkedAt: this.clock.now().toISOString(),
    });
    try {
      await this.sync(list.id);
    } catch {
      // The error is on the link; the screen shows it beside the list.
    }
    this.changed([list.id]);
    return this.getList(list.id);
  }

  /** Unlinks a list. Orbit keeps every to-do; the service keeps its copy too. */
  public async unlink(listId: TodoListId): Promise<TodoList> {
    await this.getList(listId);
    await this.store.deleteLink(listId);
    this.changed([listId]);
    return this.getList(listId);
  }

  /**
   * Deletes a linked list's copy at its service (with its to-dos there), when the user chose to
   * delete it everywhere. Orbit's own copy is deleted after, by the to-dos service.
   */
  public async deleteAtService(listId: TodoListId): Promise<void> {
    const link: StoredLink | undefined = await this.store.getLink(listId);
    if (link === undefined) {
      return;
    }
    await this.providers
      .get(link.service)
      .deleteRemoteList({ accountId: link.accountId, remoteListId: link.remoteListId });
  }

  /**
   * Moves a list to another service: a last sync with the old one (so nothing it holds is missed),
   * then a new list at the new one, which gets every to-do.
   */
  public async move(request: MoveTodoListRequest): Promise<TodoList> {
    const list: TodoList = await this.getList(request.listId);
    await this.usable(request.service, request.accountId);
    if (list.link !== undefined) {
      await this.sync(list.id);
      await this.store.deleteLink(list.id);
    }
    return this.link({ listId: list.id, service: request.service, accountId: request.accountId });
  }

  /** Copies a service's list into a new Orbit list linked to it, as when leaving Microsoft To Do. */
  public async importRemote(request: ImportRemoteListRequest): Promise<TodoList> {
    const provider: TodoSyncProvider = await this.usable(request.service, request.accountId);
    const remote: RemoteTodoList | undefined = (await provider.listRemoteLists(request.accountId)).find(
      (candidate: RemoteTodoList): boolean => candidate.id === request.remoteListId,
    );
    if (remote === undefined) {
      throw new TodoSyncUnavailableError(`${provider.label} has no such list.`);
    }
    if ((await this.store.findLinkedList(provider.service, remote.id)) !== undefined) {
      throw new TodoListAlreadyLinkedError(
        `${provider.label}'s list "${remote.name}" is already linked to an Orbit list.`,
      );
    }
    const list: TodoList = await this.todos.createList({ name: remote.name.trim() || provider.label });
    return this.link({
      listId: list.id,
      service: provider.service,
      accountId: request.accountId,
      remoteListId: remote.id,
    });
  }

  /**
   * Syncs one linked list. Two syncs of the same list never run at once: the second waits for
   * the first's result.
   */
  public async sync(listId: TodoListId): Promise<TodoSyncResult> {
    const running: Promise<TodoSyncResult> | undefined = this.running.get(listId);
    if (running !== undefined) {
      return running;
    }
    const started: Promise<TodoSyncResult> = this.runSync(listId).finally((): void => {
      this.running.delete(listId);
    });
    this.running.set(listId, started);
    return started;
  }

  private async runSync(listId: TodoListId): Promise<TodoSyncResult> {
    const link: StoredLink | undefined = await this.store.getLink(listId);
    if (link === undefined) {
      throw new TodoListNotLinkedError(listId);
    }
    const provider: TodoSyncProvider = this.providers.get(link.service);
    const target: RemoteListTarget = { accountId: link.accountId, remoteListId: link.remoteListId };
    const pending: ReadonlyArray<PendingTodoChange> = await this.store.pendingChanges(listId);
    try {
      const pull: RemotePull = await provider.pull(target, link.syncToken);
      const pulled: number = await this.applyChanged(listId, provider, pull.changed);
      const deleted: number = await this.applyDeleted(listId, await this.deletedThere(listId, pull), pending);
      const pushed: number = await this.push(listId, provider, target, pending);
      const syncedAt: string = this.clock.now().toISOString();
      const lastSeq: number | undefined = pending.at(-1)?.seq;
      if (lastSeq !== undefined) {
        await this.store.clearChanges(listId, lastSeq);
      }
      await this.store.updateLinkState(listId, {
        syncToken: pull.nextToken ?? null,
        lastSyncedAt: syncedAt,
        lastError: null,
      });
      if (pulled + deleted > 0) {
        this.changed([listId]);
      }
      return { listId, pulled, pushed, deleted, syncedAt };
    } catch (error: unknown) {
      await this.store.updateLinkState(listId, { lastError: error instanceof Error ? error.message : String(error) });
      this.changed([listId]);
      throw error;
    }
  }

  private async applyChanged(
    listId: TodoListId,
    provider: TodoSyncProvider,
    changed: ReadonlyArray<RemoteTodo>,
  ): Promise<number> {
    let count: number = 0;
    const now: string = this.clock.now().toISOString();
    for (const remote of changed) {
      const todoId: TodoId | undefined = await this.store.todoIdForRemote(listId, remote.remoteId);
      const local: Todo | undefined = todoId === undefined ? undefined : await this.store.getTodo(todoId);
      if (local === undefined) {
        const created: Todo = sanitiseTodo(await this.fromRemote(listId, provider, remote, now));
        await this.store.saveTodo(created, this.timesFor(provider, remote.updatedAt), false);
        await this.store.mapRemote(listId, created.id, remote.remoteId);
        await this.store.setRemoteBase(listId, created.id, syncBaseOf(created, provider.fields));
        count += 1;
      } else {
        // With a record of what both sides last agreed on, who changed what is told without
        // clocks; a to-do mapped before that record existed falls back to the times.
        const base: SyncBase | undefined = await this.store.remoteBase(listId, local.id);
        const times: FieldTimes = await this.store.getFieldTimes(local.id);
        const merged: MergedTodo =
          base === undefined
            ? mergeRemoteTodo(local, times, remote, provider.fields, now)
            : mergeWithBase(local, times, remote, base, provider.fields, now);
        const saved: Todo = sanitiseTodo(merged.todo);
        await this.store.saveTodo(saved, merged.fieldTimes, false);
        await this.store.setRemoteBase(listId, local.id, this.agreedBase(saved, remote, provider));
        count += merged.isChanged ? 1 : 0;
      }
    }
    return count;
  }

  /** The service's ids of to-dos it deleted: those it says went, and those Orbit knows it no longer has. */
  private async deletedThere(listId: TodoListId, pull: RemotePull): Promise<ReadonlyArray<string>> {
    if (pull.presentIds === undefined) {
      return pull.deletedIds;
    }
    const present: ReadonlySet<string> = new Set<string>(pull.presentIds);
    const missing: ReadonlyArray<string> = (await this.store.remoteIdsOf(listId)).filter(
      (remoteId: string): boolean => !present.has(remoteId),
    );
    return [...new Set<string>([...pull.deletedIds, ...missing])];
  }

  /**
   * Deletes in Orbit what the service deleted. One Orbit changed since the last sync is kept, no
   * longer mapped, so the push that follows sends it back as a new to-do.
   */
  private async applyDeleted(
    listId: TodoListId,
    deletedIds: ReadonlyArray<string>,
    pending: ReadonlyArray<PendingTodoChange>,
  ): Promise<number> {
    const changedHere: ReadonlySet<TodoId> = new Set<TodoId>(
      pending
        .filter((change: PendingTodoChange): boolean => !change.isDeleted)
        .map((change: PendingTodoChange): TodoId => change.todoId),
    );
    let count: number = 0;
    for (const remoteId of deletedIds) {
      const todoId: TodoId | undefined = await this.store.todoIdForRemote(listId, remoteId);
      const todo: Todo | undefined = todoId === undefined ? undefined : await this.store.getTodo(todoId);
      if (todo === undefined) {
        continue;
      }
      if (changedHere.has(todo.id)) {
        await this.store.forgetRemote(listId, todo.id);
        continue;
      }
      await this.store.deleteTodo(todo, this.clock.now().toISOString(), false);
      count += 1;
    }
    return count;
  }

  private async push(
    listId: TodoListId,
    provider: TodoSyncProvider,
    target: RemoteListTarget,
    pending: ReadonlyArray<PendingTodoChange>,
  ): Promise<number> {
    // Only the latest change to each to-do matters: the push always sends it as it now is.
    const latest: Map<TodoId, PendingTodoChange> = new Map<TodoId, PendingTodoChange>();
    for (const change of pending) {
      latest.delete(change.todoId);
      latest.set(change.todoId, change);
    }
    let count: number = 0;
    for (const change of latest.values()) {
      if (change.isDeleted) {
        if (change.remoteId !== undefined) {
          await provider.delete(target, change.remoteId);
          count += 1;
        }
        continue;
      }
      const todo: Todo | undefined = await this.store.getTodo(change.todoId);
      if (todo?.listId !== listId || todo.isArchived) {
        continue;
      }
      const remoteId: string | undefined = await this.store.remoteIdFor(listId, todo.id);
      if (remoteId === undefined) {
        await this.createAtService(listId, provider, target, todo);
        count += 1;
        continue;
      }
      const changed: ReadonlySet<TodoField> = this.changedSinceBase(
        todo,
        await this.store.remoteBase(listId, todo.id),
        provider.fields,
      );
      if (changed.size === 0) {
        continue;
      }
      try {
        await provider.update(target, remoteId, todo, changed);
      } catch (error: unknown) {
        if (!(error instanceof RemoteTodoMissingError)) {
          throw error;
        }
        // Deleted there, changed here: the change wins, as a new to-do at the service.
        await this.createAtService(listId, provider, target, todo);
        count += 1;
        continue;
      }
      await this.store.setRemoteBase(listId, todo.id, syncBaseOf(todo, provider.fields));
      count += 1;
    }
    return count;
  }

  private async createAtService(
    listId: TodoListId,
    provider: TodoSyncProvider,
    target: RemoteListTarget,
    todo: Todo,
  ): Promise<void> {
    await this.store.mapRemote(listId, todo.id, await provider.create(target, todo));
    await this.store.setRemoteBase(listId, todo.id, syncBaseOf(todo, provider.fields));
  }

  /** The service's fields Orbit's copy differs in from what both last agreed; all of them, unknown. */
  private changedSinceBase(
    todo: Todo,
    base: SyncBase | undefined,
    fields: ReadonlySet<TodoField>,
  ): ReadonlySet<TodoField> {
    if (base === undefined) {
      return fields;
    }
    const now: SyncBase = syncBaseOf(todo, fields);
    return new Set<TodoField>(
      [...fields].filter(
        (field: TodoField): boolean => JSON.stringify(now[field] ?? null) !== JSON.stringify(base[field] ?? null),
      ),
    );
  }

  /**
   * The base after a pull: the service's values. Where Orbit kept its own (it changed them), the
   * push that follows sends them and records them as agreed.
   */
  private agreedBase(saved: Todo, remote: RemoteTodo, provider: TodoSyncProvider): SyncBase {
    let fromService: Todo = saved;
    for (const field of provider.fields) {
      fromService = withRemoteField(fromService, field, remote);
    }
    return syncBaseOf(fromService, provider.fields);
  }

  private async fromRemote(
    listId: TodoListId,
    provider: TodoSyncProvider,
    remote: RemoteTodo,
    now: string,
  ): Promise<Todo> {
    const keeps: (field: TodoField) => boolean = (field: TodoField): boolean => provider.fields.has(field);
    return {
      id: createTodoId(),
      listId,
      title: remote.title.trim() === '' ? 'Untitled' : remote.title,
      notes: keeps(TodoField.Notes) ? (remote.notes ?? '') : '',
      due: keeps(TodoField.Due) ? remote.due : undefined,
      reminderAt: keeps(TodoField.Reminder) ? remote.reminderAt : undefined,
      repeat: keeps(TodoField.Repeat) ? remote.repeat : undefined,
      priority: this.priorityOf(remote, keeps),
      isFlagged: keeps(TodoField.Flagged) ? (remote.isFlagged ?? false) : false,
      completedAt: keeps(TodoField.Completed) ? remote.completedAt : undefined,
      isArchived: false,
      order: await this.store.nextOrder(listId),
      steps: keeps(TodoField.Steps) ? matchSteps([], remote.steps ?? []) : [],
      tags: keeps(TodoField.Tags) ? [...new Set<string>(remote.tags ?? [])] : [],
      createdAt: now,
      updatedAt: now,
    };
  }

  private priorityOf(remote: RemoteTodo, keeps: (field: TodoField) => boolean): TodoPriority {
    if (keeps(TodoField.Priority)) {
      return remote.priority ?? TodoPriority.None;
    }
    return keeps(TodoField.HighPriority) && remote.isHighPriority === true ? TodoPriority.High : TodoPriority.None;
  }

  private timesFor(provider: TodoSyncProvider, at: string): FieldTimes {
    return Object.fromEntries([...provider.fields].map((field: TodoField): [TodoField, string] => [field, at]));
  }

  private async remoteListFor(
    provider: TodoSyncProvider,
    request: LinkTodoListRequest,
    name: string,
  ): Promise<RemoteTodoList> {
    if (request.remoteListId === undefined) {
      return provider.createRemoteList(request.accountId, name);
    }
    const remote: RemoteTodoList | undefined = (await provider.listRemoteLists(request.accountId)).find(
      (candidate: RemoteTodoList): boolean => candidate.id === request.remoteListId,
    );
    if (remote === undefined) {
      throw new TodoSyncUnavailableError(`${provider.label} has no such list.`);
    }
    return remote;
  }

  private async usable(service: TodoSyncService, accountId: AccountId | undefined): Promise<TodoSyncProvider> {
    const provider: TodoSyncProvider = this.providers.get(service);
    const availability: TodoProviderAvailability = await this.availabilityOf(provider);
    if (!availability.isAvailable) {
      throw new TodoSyncUnavailableError(availability.note ?? `${provider.label} can't be used here.`);
    }
    if (
      provider.needsAccount &&
      !availability.accounts.some((account: TodoLinkAccount): boolean => account.id === accountId)
    ) {
      throw new TodoSyncUnavailableError(`Choose a connected account to link to ${provider.label}.`);
    }
    return provider;
  }

  private async availabilityOf(provider: TodoSyncProvider): Promise<TodoProviderAvailability> {
    try {
      return await provider.availability();
    } catch (error: unknown) {
      return { isAvailable: false, accounts: [], note: error instanceof Error ? error.message : String(error) };
    }
  }

  private async getList(listId: TodoListId): Promise<TodoList> {
    const list: TodoList | undefined = await this.store.getList(listId);
    if (list === undefined) {
      throw new TodoListNotFoundError(listId);
    }
    return list;
  }
}
