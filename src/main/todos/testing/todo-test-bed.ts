import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { TodoSyncService } from '@shared/todos/todo-sync-service';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { TodoSyncEngine } from '../sync/todo-sync-engine';
import { TodoSyncProviders } from '../sync/todo-sync-providers';
import { TodoService } from '../todo-service';
import { TodoStore } from '../todo-store';
import { todosMigrations } from '../todos-migrations';
import { FakeClock } from './fake-clock';
import { FakeSyncProvider } from './fake-sync-provider';

/**
 * The to-dos part over an in-memory database, a fake clock and two fake services.
 */
export class TodoTestBed {
  public readonly database: InProcessDatabase = new InProcessDatabase();
  public readonly clock: FakeClock = new FakeClock(new Date('2026-11-20T10:00:00.000Z'));
  public readonly store: TodoStore = new TodoStore(this.database);
  public readonly microsoft: FakeSyncProvider = new FakeSyncProvider(TodoSyncService.MicrosoftTodo, this.clock);
  public readonly apple: FakeSyncProvider = new FakeSyncProvider(TodoSyncService.AppleReminders, this.clock);
  public readonly providers: TodoSyncProviders = new TodoSyncProviders([this.microsoft, this.apple]);
  public readonly changes: Array<ReadonlyArray<TodoListId>> = [];
  /** The default reminders; tests may change them. */
  public reminderSettings: TodoReminderSettings = defaultTodoReminderSettings;
  public readonly service: TodoService = new TodoService(
    this.store,
    this.clock,
    this.providers,
    (listIds: ReadonlyArray<TodoListId>): void => {
      this.changes.push(listIds);
    },
    (): TodoReminderSettings => this.reminderSettings,
  );
  public readonly engine: TodoSyncEngine = new TodoSyncEngine(
    this.store,
    this.service,
    this.providers,
    this.clock,
    (): void => undefined,
  );

  public static async create(): Promise<TodoTestBed> {
    const bed: TodoTestBed = new TodoTestBed();
    await new Migrator(bed.database, todosMigrations).migrate();
    return bed;
  }

  /** Moves the clock on a minute, so the next change is clearly later. */
  public tick(): void {
    this.clock.advance(60_000);
  }
}
