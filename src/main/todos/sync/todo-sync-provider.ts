import type { AccountId } from '@shared/accounts/account-id';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { Todo } from '@shared/todos/todo';
import type { TodoSyncService } from '@shared/todos/todo-sync-service';

import type { TodoField } from '../todo-field';
import type { RemoteListTarget } from './remote-list-target';
import type { RemotePull } from './remote-pull';
import type { TodoProviderAvailability } from './todo-provider-availability';

/**
 * One outside service a list can be linked to. The sync engine does the bookkeeping (change log,
 * bookmarks, merging); a provider only speaks the service's language. Anything it reads from the
 * service is checked before it is believed.
 */
export abstract class TodoSyncProvider {
  public abstract readonly service: TodoSyncService;
  public abstract readonly label: string;
  public abstract readonly isExperimental: boolean;
  public abstract readonly needsAccount: boolean;
  /** The fields the service keeps; the rest stay Orbit's alone. */
  public abstract readonly fields: ReadonlySet<TodoField>;
  /** What stays in Orbit alone, and why, in words the list's settings show. */
  public abstract readonly limits: string;
  /**
   * Whether the service makes the next occurrence of a repeating to-do itself when one is
   * completed, so Orbit must not make another.
   */
  public abstract readonly managesRepeats: boolean;

  public abstract availability(): Promise<TodoProviderAvailability>;

  public abstract listRemoteLists(accountId: AccountId | undefined): Promise<ReadonlyArray<RemoteTodoList>>;

  public abstract createRemoteList(accountId: AccountId | undefined, name: string): Promise<RemoteTodoList>;

  /**
   * @param target The list.
   * @param token The bookmark from the last sync, if any.
   * @returns Returns what changed since.
   */
  public abstract pull(target: RemoteListTarget, token: string | undefined): Promise<RemotePull>;

  /** @returns Returns the service's id for the new to-do. */
  public abstract create(target: RemoteListTarget, todo: Todo): Promise<string>;

  /**
   * Sends the fields Orbit changed, and only those, so nothing else the service holds (formatting
   * Orbit can't read, a repeat it reads only in part) is written over.
   * @param changed The fields that differ from what both sides last agreed; never empty.
   * @throws RemoteTodoMissingError when the service no longer has it.
   */
  public abstract update(
    target: RemoteListTarget,
    remoteId: string,
    todo: Todo,
    changed: ReadonlySet<TodoField>,
  ): Promise<void>;

  /** Deletes the service's copy; one that is already gone is not an error. */
  public abstract delete(target: RemoteListTarget, remoteId: string): Promise<void>;

  /** Deletes the whole list at the service, with its to-dos; one already gone is not an error. */
  public abstract deleteRemoteList(target: RemoteListTarget): Promise<void>;
}
