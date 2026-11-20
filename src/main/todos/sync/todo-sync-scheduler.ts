import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';

import type { CancelTimer } from '../clock/cancel-timer';
import type { Clock } from '../clock/clock';
import type { TodoStore } from '../todo-store';
import type { TodoSyncEngine } from './todo-sync-engine';

/** How long after a change a linked list syncs, so a burst of edits goes in one push. */
const settleDelay: number = 5000;
/** How often every linked list syncs, to bring in changes made elsewhere. */
const pollInterval: number = 5 * 60 * 1000;

/**
 * Decides when linked lists sync: shortly after a local change, and every few minutes. Failures
 * are recorded on the link by the engine and reported here, never thrown into a timer.
 */
export class TodoSyncScheduler {
  private readonly pending: Map<TodoListId, CancelTimer> = new Map<TodoListId, CancelTimer>();
  private cancelPoll: CancelTimer | undefined = undefined;
  private isStopped: boolean = false;

  public constructor(
    private readonly engine: TodoSyncEngine,
    private readonly store: TodoStore,
    private readonly clock: Clock,
    private readonly onError: (error: unknown) => void,
  ) {}

  public start(): void {
    this.isStopped = false;
    this.schedulePoll(settleDelay * 2);
  }

  public stop(): void {
    this.isStopped = true;
    this.cancelPoll?.();
    for (const cancel of this.pending.values()) {
      cancel();
    }
    this.pending.clear();
  }

  /** Syncs the lists soon, if they are linked. */
  public request(listIds: ReadonlyArray<TodoListId>): void {
    for (const listId of listIds) {
      this.pending.get(listId)?.();
      this.pending.set(
        listId,
        this.clock.setTimer(settleDelay, (): void => {
          this.pending.delete(listId);
          void this.syncIfLinked(listId);
        }),
      );
    }
  }

  /** Syncs every linked list now, one after another. */
  public async syncAll(): Promise<void> {
    const lists: ReadonlyArray<TodoList> = await this.store.listLists();
    for (const list of lists) {
      if (list.link !== undefined) {
        await this.syncIfLinked(list.id);
      }
    }
  }

  private async syncIfLinked(listId: TodoListId): Promise<void> {
    if (this.isStopped) {
      return;
    }
    try {
      if ((await this.store.getLink(listId)) !== undefined) {
        await this.engine.sync(listId);
      }
    } catch (error: unknown) {
      this.onError(error);
    }
  }

  private schedulePoll(delay: number): void {
    this.cancelPoll = this.clock.setTimer(delay, (): void => {
      void this.poll();
    });
  }

  private async poll(): Promise<void> {
    try {
      await this.syncAll();
    } catch (error: unknown) {
      this.onError(error);
    }
    if (!this.isStopped) {
      this.schedulePoll(pollInterval);
    }
  }
}
