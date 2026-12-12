import type { AccountId } from '@shared/accounts/account-id';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { Todo } from '@shared/todos/todo';
import type { TodoStep } from '@shared/todos/todo-step';
import { TodoSyncService } from '@shared/todos/todo-sync-service';

import type { RemoteListTarget } from '../sync/remote-list-target';
import type { RemotePull } from '../sync/remote-pull';
import type { RemoteTodo } from '../sync/remote-todo';
import type { RemoteTodoStep } from '../sync/remote-todo-step';
import { RemoteTodoMissingError } from '../sync/remote-todo-missing-error';
import type { TodoProviderAvailability } from '../sync/todo-provider-availability';
import { TodoSyncProvider } from '../sync/todo-sync-provider';
import { TodoField } from '../todo-field';
import type { FakeClock } from './fake-clock';

/**
 * An outside service held in memory, with change tracking by time, for sync tests.
 */
export class FakeSyncProvider extends TodoSyncProvider {
  public readonly label: string;
  public readonly isExperimental: boolean = false;
  public readonly needsAccount: boolean = false;
  public readonly fields: ReadonlySet<TodoField> = new Set<TodoField>([
    TodoField.Title,
    TodoField.Notes,
    TodoField.Due,
    TodoField.Completed,
    TodoField.Flagged,
    TodoField.Steps,
  ]);
  public readonly limits: string = 'Tags stay in Orbit.';
  public managesRepeats: boolean = false;
  /** The fields each update sent, in order. */
  public readonly updates: Array<ReadonlySet<TodoField>> = [];
  public isAvailable: boolean = true;
  public failNextPull: boolean = false;
  public readonly lists: Map<string, string> = new Map<string, string>([['remote-list-1', 'Groceries']]);
  /** Every to-do the service has, by its id. */
  public readonly items: Map<string, RemoteTodo> = new Map<string, RemoteTodo>();
  private readonly deleted: Array<string> = [];
  /** The service's own change marker for each to-do, as a delta query has, apart from any clock. */
  private readonly changedAt: Map<string, number> = new Map<string, number>();
  private changes: number = 0;
  private nextId: number = 1;
  /** How far the service's clock is off this computer's, in milliseconds. */
  public clockSkew: number = 0;

  public constructor(
    public readonly service: TodoSyncService,
    private readonly clock: FakeClock,
  ) {
    super();
    this.label = service === TodoSyncService.MicrosoftTodo ? 'Microsoft To Do' : 'Apple Reminders';
  }

  public async availability(): Promise<TodoProviderAvailability> {
    return Promise.resolve({
      isAvailable: this.isAvailable,
      accounts: [],
      note: this.isAvailable ? undefined : 'Off.',
    });
  }

  public async listRemoteLists(_accountId: AccountId | undefined): Promise<ReadonlyArray<RemoteTodoList>> {
    return Promise.resolve(
      [...this.lists.entries()].map(([id, name]: [string, string]): RemoteTodoList => ({ id, name })),
    );
  }

  public async createRemoteList(_accountId: AccountId | undefined, name: string): Promise<RemoteTodoList> {
    const id: string = `remote-list-${String(this.lists.size + 1)}`;
    this.lists.set(id, name);
    return Promise.resolve({ id, name });
  }

  public async pull(_target: RemoteListTarget, token: string | undefined): Promise<RemotePull> {
    if (this.failNextPull) {
      this.failNextPull = false;
      throw new Error('The service is down.');
    }
    const since: number = token === undefined ? 0 : Number(token);
    const changed: ReadonlyArray<RemoteTodo> = [...this.items.values()].filter(
      (item: RemoteTodo): boolean => (this.changedAt.get(item.remoteId) ?? 0) > since,
    );
    const deletedIds: ReadonlyArray<string> = this.deleted.splice(0);
    return Promise.resolve({ changed, deletedIds, nextToken: String(this.changes) });
  }

  public async create(_target: RemoteListTarget, todo: Todo): Promise<string> {
    const remoteId: string = `remote-${String(this.nextId++)}`;
    this.items.set(remoteId, this.toRemote(remoteId, todo));
    this.changedAt.set(remoteId, ++this.changes);
    return Promise.resolve(remoteId);
  }

  public async update(
    _target: RemoteListTarget,
    remoteId: string,
    todo: Todo,
    changed: ReadonlySet<TodoField>,
  ): Promise<void> {
    const current: RemoteTodo | undefined = this.items.get(remoteId);
    if (current === undefined) {
      throw new RemoteTodoMissingError(remoteId);
    }
    this.updates.push(changed);
    // Only what was sent changes, as at a real service.
    const sent: RemoteTodo = this.toRemote(remoteId, todo);
    this.items.set(remoteId, {
      ...current,
      updatedAt: sent.updatedAt,
      ...(changed.has(TodoField.Title) ? { title: sent.title } : {}),
      ...(changed.has(TodoField.Notes) ? { notes: sent.notes } : {}),
      ...(changed.has(TodoField.Due) ? { due: sent.due } : {}),
      ...(changed.has(TodoField.Completed) ? { completedAt: sent.completedAt } : {}),
      ...(changed.has(TodoField.Flagged) ? { isFlagged: sent.isFlagged } : {}),
      ...(changed.has(TodoField.Steps) ? { steps: sent.steps } : {}),
    });
    this.changedAt.set(remoteId, ++this.changes);
    return Promise.resolve();
  }

  public async delete(_target: RemoteListTarget, remoteId: string): Promise<void> {
    this.items.delete(remoteId);
    return Promise.resolve();
  }

  public async deleteRemoteList(target: RemoteListTarget): Promise<void> {
    this.lists.delete(target.remoteListId);
    this.items.clear();
    return Promise.resolve();
  }

  /** Changes or adds a to-do at the service, as another device would. */
  public edit(remoteId: string, fields: Partial<RemoteTodo>): void {
    const current: RemoteTodo = this.items.get(remoteId) ?? { remoteId, updatedAt: '', title: '' };
    this.items.set(remoteId, { ...current, ...fields, remoteId, updatedAt: this.serviceTime() });
    this.changedAt.set(remoteId, ++this.changes);
  }

  /** Deletes a to-do at the service, as another device would. */
  public remove(remoteId: string): void {
    this.items.delete(remoteId);
    this.deleted.push(remoteId);
  }

  public byTitle(title: string): RemoteTodo | undefined {
    return [...this.items.values()].find((item: RemoteTodo): boolean => item.title === title);
  }

  /** The time by the service's own clock, which may be off. */
  private serviceTime(): string {
    return new Date(this.clock.now().getTime() + this.clockSkew).toISOString();
  }

  private toRemote(remoteId: string, todo: Todo): RemoteTodo {
    return {
      remoteId,
      updatedAt: this.serviceTime(),
      title: todo.title,
      notes: todo.notes,
      due: todo.due,
      completedAt: todo.completedAt,
      isFlagged: todo.isFlagged,
      steps: todo.steps.map((step: TodoStep): RemoteTodoStep => ({ title: step.title, isCompleted: step.isCompleted })),
    };
  }
}
