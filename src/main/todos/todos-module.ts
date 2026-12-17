import { todosChangedContract } from '@shared/ipc/contracts/todos-changed-contract';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import { MenuCommand } from '@shared/menus/menu-command';
import { powerMonitor } from 'electron';

import type { FeatureContext } from '../app/feature-context';
import { FeatureModule } from '../app/feature-module';
import type { SharedAttachments } from '../files/shared-attachments';
import type { Migration } from '../storage/migration';
import { TodosActions } from './actions/todos-actions';
import { TodoAttachmentHandlers } from './attachments/todo-attachment-handlers';
import { TodoAttachmentStore } from './attachments/todo-attachment-store';
import { TodoAttachments } from './attachments/todo-attachments';
import { AppleRemindersProvider } from './apple/apple-reminders-provider';
import { OsascriptJxaRunner } from './apple/osascript-jxa-runner';
import { SystemClock } from './clock/system-clock';
import { ElectronTodoFiles } from './files/electron-todo-files';
import { TodoTransfer } from './files/todo-transfer';
import { FetchGraphTransport } from './microsoft/fetch-graph-transport';
import { MicrosoftTodoProvider } from './microsoft/microsoft-todo-provider';
import { ElectronTodoNotifier } from './reminders/electron-todo-notifier';
import { TodoReminderScheduler } from './reminders/todo-reminder-scheduler';
import { TodoSyncEngine } from './sync/todo-sync-engine';
import { TodoSyncProviders } from './sync/todo-sync-providers';
import { TodoSyncScheduler } from './sync/todo-sync-scheduler';
import { TodoAccounts } from './todo-accounts';
import { TodoService } from './todo-service';
import { TodoSettingsHandlers } from './todo-settings-handlers';
import { TodoSettingsStore } from './todo-settings-store';
import { TodoSourceOpener } from './todo-source-opener';
import { TodoStore } from './todo-store';
import { AppMenuSection } from '../menus/app-menu-section';
import { ElectronGlobalShortcuts } from './quick-add/electron-global-shortcuts';
import { ElectronQuickAddWindow } from './quick-add/electron-quick-add-window';
import { QuickAddHandlers } from './quick-add/quick-add-handlers';
import { QuickAddShortcut } from './quick-add/quick-add-shortcut';
import { todosMigrations } from './todos-migrations';
import { TodosHandlers } from './todos-handlers';

/**
 * The to-dos part: Orbit's own lists in SQLite, reminders, links to Microsoft To Do and Apple
 * Reminders, attached files (in the store the notes part provides), export and import, its
 * messages and its actions.
 */
export class TodosModule extends FeatureModule {
  public readonly name: string = 'todos';
  public readonly migrations: ReadonlyArray<Migration> = todosMigrations;

  private reminders: TodoReminderScheduler | undefined = undefined;
  private syncs: TodoSyncScheduler | undefined = undefined;
  private quickAddShortcut: QuickAddShortcut | undefined = undefined;
  private attachments: TodoAttachments | undefined = undefined;

  public async start(context: FeatureContext): Promise<void> {
    const clock: SystemClock = new SystemClock();
    // Files taken off to-dos (a to-do or list deleted, here or by a sync) go once nothing else uses them.
    const store: TodoStore = new TodoStore(context.database, (): void => {
      void this.attachments?.tidy();
    });
    const accounts: TodoAccounts = new TodoAccounts(context.accounts);
    const providers: TodoSyncProviders = new TodoSyncProviders([
      new MicrosoftTodoProvider(
        (): ReturnType<TodoAccounts['directory']> => accounts.directory(),
        new FetchGraphTransport(),
      ),
      new AppleRemindersProvider(process.platform, new OsascriptJxaRunner(), clock),
    ]);
    const publish: () => void = (): void => {
      context.events.publish(todosChangedContract, { changedAt: clock.now().toISOString() });
    };
    const settings: TodoSettingsStore = new TodoSettingsStore(context.database);
    await settings.load();
    const service: TodoService = new TodoService(
      store,
      clock,
      providers,
      (listIds: ReadonlyArray<TodoListId>): void => {
        publish();
        this.syncs?.request(listIds);
      },
      (): TodoReminderSettings => settings.reminders,
    );
    const engine: TodoSyncEngine = new TodoSyncEngine(store, service, providers, clock, publish);
    this.syncs = new TodoSyncScheduler(engine, store, clock, (error: unknown): void => {
      context.logger.warn('todos', 'A linked to-do list did not sync.', error);
    });
    new TodosHandlers(
      service,
      engine,
      new TodoTransfer(service, new ElectronTodoFiles(), clock),
      new TodoSourceOpener(context.actions, context.logger),
    ).register(context.ipc);
    new TodosActions(service).register(context.actions);
    this.attachments = new TodoAttachments(
      new TodoAttachmentStore(context.database),
      store,
      (): SharedAttachments => context.attachments.get(),
      clock,
      publish,
      (error: unknown): void => {
        context.logger.warn('todos', 'Could not delete files no to-do or note uses.', error);
      },
    );
    new TodoAttachmentHandlers(this.attachments).register(context.ipc);
    new TodoSettingsHandlers(settings).register(context.ipc);
    const quickAdd: ElectronQuickAddWindow = new ElectronQuickAddWindow(context.windows, process.platform);
    this.quickAddShortcut = new QuickAddShortcut(
      settings,
      new ElectronGlobalShortcuts(),
      quickAdd,
      process.platform,
      context.logger,
    );
    new QuickAddHandlers(quickAdd, this.quickAddShortcut).register(context.ipc);
    this.quickAddShortcut.start();
    // Works from every part; the shortcut set in Settings › To-dos works from every app too.
    context.menu.add({ section: AppMenuSection.File, label: 'Quick Add To-do…', command: MenuCommand.QuickAddTodo });
    await this.ensureFirstList(store, service);
    this.reminders = new TodoReminderScheduler(
      store,
      service,
      new ElectronTodoNotifier(),
      context.orbitEvents,
      clock,
      (): void => {
        void context.windows.open('todos');
      },
      (error: unknown): void => {
        context.logger.error('todos', 'Checking reminders failed.', error);
      },
    );
    this.reminders.start();
    const reminders: TodoReminderScheduler = this.reminders;
    powerMonitor.on('resume', (): void => {
      reminders.resumed();
    });
    this.syncs.start();
  }

  public override async stop(): Promise<void> {
    this.reminders?.stop();
    this.syncs?.stop();
    this.quickAddShortcut?.stop();
    await Promise.resolve();
  }

  // A first list, so quick add works the first time the part opens.
  private async ensureFirstList(store: TodoStore, service: TodoService): Promise<void> {
    const lists: ReadonlyArray<TodoList> = await store.listLists();
    if (lists.length === 0) {
      await service.createList({ name: 'To-dos', icon: 'checkbox' });
    }
  }
}
