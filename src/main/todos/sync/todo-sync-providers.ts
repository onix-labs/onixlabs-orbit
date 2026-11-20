import type { TodoSyncService } from '@shared/todos/todo-sync-service';

import type { TodoSyncProvider } from './todo-sync-provider';
import { TodoSyncUnavailableError } from './todo-sync-unavailable-error';

/**
 * The providers Orbit knows, one per service.
 */
export class TodoSyncProviders {
  private readonly byService: ReadonlyMap<TodoSyncService, TodoSyncProvider>;

  public constructor(providers: ReadonlyArray<TodoSyncProvider>) {
    this.byService = new Map<TodoSyncService, TodoSyncProvider>(
      providers.map((provider: TodoSyncProvider): [TodoSyncService, TodoSyncProvider] => [provider.service, provider]),
    );
  }

  public all(): ReadonlyArray<TodoSyncProvider> {
    return [...this.byService.values()];
  }

  public get(service: TodoSyncService): TodoSyncProvider {
    const provider: TodoSyncProvider | undefined = this.byService.get(service);
    if (provider === undefined) {
      throw new TodoSyncUnavailableError(`Orbit cannot link to ${service}.`);
    }
    return provider;
  }

  public find(service: TodoSyncService): TodoSyncProvider | undefined {
    return this.byService.get(service);
  }
}
