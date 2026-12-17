import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import { defaultTodoReminderSettings } from '@shared/todos/default-todo-reminder-settings';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import type { TodoDraft } from '@shared/todos/todo-draft';
import type { TodoLinkServiceInfo } from '@shared/todos/todo-link-service-info';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoListId } from '@shared/todos/todo-list-id';
import { TodoPriority } from '@shared/todos/todo-priority';
import type { TodoReminderSettings } from '@shared/todos/todo-reminder-settings';
import type { TodoStep } from '@shared/todos/todo-step';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { Weekday } from '@shared/todos/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountDirectory } from '../../accounts/account-directory';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { AppleRemindersProvider } from '../apple/apple-reminders-provider';
import type { AppleReminder } from '../apple/apple-reminder';
import type { GraphChecklistItem } from '../microsoft/graph-checklist-item';
import type { GraphRequest } from '../microsoft/graph-request';
import { MicrosoftTodoProvider } from '../microsoft/microsoft-todo-provider';
import { FakeClock } from '../testing/fake-clock';
import { FakeGraphTodo } from '../testing/fake-graph-todo';
import { FakeReminders } from '../testing/fake-reminders';
import { TodoService } from '../todo-service';
import { TodoStore } from '../todo-store';
import { todosMigrations } from '../todos-migrations';
import { TodoSyncEngine } from './todo-sync-engine';
import { TodoSyncProviders } from './todo-sync-providers';

function toAccountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(`${value} is not an account id.`);
  }
  return value;
}

const accountId: AccountId = toAccountId('account-ms-1');

class OneMicrosoftAccount extends AccountDirectory {
  private readonly account: Account = {
    id: accountId,
    provider: AccountProvider.Microsoft,
    email: 'sam@outlook.com',
    displayName: 'Sam',
    capabilities: [AccountCapability.Tasks],
  };

  public async list(_capability?: AccountCapability): Promise<ReadonlyArray<Account>> {
    return Promise.resolve([this.account]);
  }

  public async get(_accountId: AccountId): Promise<Account | undefined> {
    return Promise.resolve(this.account);
  }

  public async getPassword(_accountId: AccountId): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  public async reportPasswordRefused(_accountId: AccountId): Promise<void> {
    await Promise.resolve();
  }

  public async getAccessToken(_accountId: AccountId, _scopes: ReadonlyArray<string>): Promise<string> {
    return Promise.resolve('token');
  }
}

/** One copy of Orbit (its own database), syncing with the fake services. */
class Orbit {
  public readonly store: TodoStore;
  public readonly service: TodoService;
  public readonly engine: TodoSyncEngine;

  public constructor(
    public readonly database: InProcessDatabase,
    clock: FakeClock,
    providers: TodoSyncProviders,
  ) {
    const settings: TodoReminderSettings = defaultTodoReminderSettings;
    this.store = new TodoStore(database);
    this.service = new TodoService(
      this.store,
      clock,
      providers,
      (): void => undefined,
      (): TodoReminderSettings => settings,
    );
    this.engine = new TodoSyncEngine(this.store, this.service, providers, clock, (): void => undefined);
  }

  public async only(listId: TodoListId): Promise<Todo | undefined> {
    return (await this.service.listTodos({ listId }))[0];
  }

  public async the(listId: TodoListId): Promise<Todo> {
    const todo: Todo | undefined = await this.only(listId);
    if (todo === undefined) {
      throw new Error('The list is empty.');
    }
    return todo;
  }
}

function stepsOf(todo: Todo | undefined): ReadonlyArray<[string, boolean]> {
  return (todo?.steps ?? []).map((step: TodoStep): [string, boolean] => [step.title, step.isCompleted]);
}

const packing: TodoDraft = {
  title: 'Pack for Lisbon',
  notes: 'Light jacket',
  due: { date: '2026-12-14' },
  reminderAt: null,
  repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday] },
  priority: TodoPriority.High,
  isFlagged: true,
  tags: ['travel'],
  steps: [{ title: 'Passport', isCompleted: true }, { title: 'Charger' }],
};

describe('A to-do’s round trip through each service', (): void => {
  let clock: FakeClock;
  let graph: FakeGraphTodo;
  let reminders: FakeReminders;
  let providers: TodoSyncProviders;
  let here: Orbit;
  let elsewhere: Orbit;

  async function orbit(): Promise<Orbit> {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, todosMigrations).migrate();
    return new Orbit(database, clock, providers);
  }

  beforeEach(async (): Promise<void> => {
    clock = new FakeClock(new Date('2026-12-12T10:00:00.000Z'));
    graph = new FakeGraphTodo(clock);
    reminders = new FakeReminders(clock);
    providers = new TodoSyncProviders([
      new MicrosoftTodoProvider((): AccountDirectory => new OneMicrosoftAccount(), graph),
      new AppleRemindersProvider('darwin', reminders, clock),
    ]);
    here = await orbit();
    elsewhere = await orbit();
  });

  async function limitsOf(service: TodoSyncService): Promise<string> {
    const info: TodoLinkServiceInfo | undefined = (await here.engine.describeServices()).find(
      (candidate: TodoLinkServiceInfo): boolean => candidate.service === service,
    );
    return info?.limits ?? '';
  }

  describe('Microsoft To Do', (): void => {
    let list: TodoList;
    let remoteListId: string;

    beforeEach(async (): Promise<void> => {
      list = await here.service.createList({ name: 'Travel' });
      await here.service.createTodo(list.id, packing);
      remoteListId =
        (await here.engine.link({ listId: list.id, service: TodoSyncService.MicrosoftTodo, accountId })).link
          ?.remoteListId ?? '';
    });

    it('carries steps, the repeat, tags and high priority there and back; the flag stays, as settings say', async (): Promise<void> => {
      const imported: TodoList = await elsewhere.engine.importRemote({
        service: TodoSyncService.MicrosoftTodo,
        accountId,
        remoteListId,
      });

      const back: Todo | undefined = await elsewhere.only(imported.id);
      expect(back).toMatchObject({
        title: 'Pack for Lisbon',
        notes: 'Light jacket',
        due: { date: '2026-12-14' },
        repeat: { frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday] },
        isFlagged: false,
        tags: ['travel'],
        priority: TodoPriority.High,
      });
      expect(stepsOf(back)).toEqual([
        ['Passport', true],
        ['Charger', false],
      ]);
      expect(await limitsOf(TodoSyncService.MicrosoftTodo)).toContain('The flag');
    });

    it('brings back steps ticked, tags and repeats changed in To Do', async (): Promise<void> => {
      const task: Record<string, unknown> | undefined = graph.byTitle(remoteListId, 'Pack for Lisbon');
      const taskId: string = typeof task?.['id'] === 'string' ? task['id'] : '';
      clock.advance(60_000);
      graph.setStep(remoteListId, taskId, 'Charger', true);
      graph.setStep(remoteListId, taskId, 'Adapter', false);
      graph.edit(remoteListId, taskId, {
        categories: ['travel', 'work'],
        recurrence: { pattern: { type: 'daily', interval: 2 }, range: { type: 'noEnd', startDate: '2026-12-14' } },
      });

      await here.engine.sync(list.id);

      const todo: Todo | undefined = await here.only(list.id);
      expect(stepsOf(todo)).toEqual([
        ['Passport', true],
        ['Charger', true],
        ['Adapter', false],
      ]);
      expect(todo).toMatchObject({
        tags: ['travel', 'work'],
        repeat: { frequency: RepeatFrequency.Daily, interval: 2 },
        priority: TodoPriority.High,
      });
    });

    it('sends only what changed, leaving To Do’s formatted notes alone', async (): Promise<void> => {
      const task: Record<string, unknown> | undefined = graph.byTitle(remoteListId, 'Pack for Lisbon');
      const taskId: string = typeof task?.['id'] === 'string' ? task['id'] : '';
      clock.advance(60_000);
      graph.edit(remoteListId, taskId, { body: { content: '<p>Light <b>jacket</b></p>', contentType: 'html' } });
      await here.engine.sync(list.id);
      const todo: Todo = await here.the(list.id);
      graph.requests.length = 0;

      await here.service.updateTodo(todo.id, { title: 'Pack for Porto' });
      await here.engine.sync(list.id);

      const patches: ReadonlyArray<GraphRequest> = graph.requests.filter(
        (request: GraphRequest): boolean => request.method === 'PATCH',
      );
      expect(patches.map((request: GraphRequest): unknown => request.body)).toEqual([{ title: 'Pack for Porto' }]);
      expect(graph.byTitle(remoteListId, 'Pack for Porto')?.['body']).toEqual({
        content: '<p>Light <b>jacket</b></p>',
        contentType: 'html',
      });
    });

    it('lowers a high priority to none when To Do’s star comes off, and raises it when it goes back on', async (): Promise<void> => {
      const taskId: unknown = graph.byTitle(remoteListId, 'Pack for Lisbon')?.['id'];
      expect(graph.byTitle(remoteListId, 'Pack for Lisbon')?.['importance']).toBe('high');
      clock.advance(60_000);
      graph.edit(remoteListId, typeof taskId === 'string' ? taskId : '', { importance: 'normal' });

      await here.engine.sync(list.id);
      const lowered: Todo = await here.the(list.id);
      clock.advance(60_000);
      graph.edit(remoteListId, typeof taskId === 'string' ? taskId : '', { importance: 'high' });
      await here.engine.sync(list.id);

      expect(lowered.priority).toBe(TodoPriority.None);
      expect((await here.the(list.id)).priority).toBe(TodoPriority.High);
    });

    it('keeps a medium or low priority in Orbit, sending To Do "normal" once, and stars it only at high', async (): Promise<void> => {
      const todo: Todo = await here.the(list.id);
      const taskId: unknown = graph.byTitle(remoteListId, 'Pack for Lisbon')?.['id'];
      const patches: () => ReadonlyArray<unknown> = (): ReadonlyArray<unknown> =>
        graph.requests
          .filter((request: GraphRequest): boolean => request.method === 'PATCH')
          .map((request: GraphRequest): unknown => request.body);

      await here.service.updateTodo(todo.id, { priority: TodoPriority.Medium });
      await here.engine.sync(list.id);
      expect(patches()).toEqual([{ importance: 'normal' }]);

      clock.advance(60_000);
      graph.edit(remoteListId, typeof taskId === 'string' ? taskId : '', { title: 'Pack for Porto' });
      await here.engine.sync(list.id);
      expect(await here.the(list.id)).toMatchObject({ title: 'Pack for Porto', priority: TodoPriority.Medium });

      await here.service.updateTodo(todo.id, { priority: TodoPriority.Low });
      await here.engine.sync(list.id);
      expect(patches()).toEqual([{ importance: 'normal' }]);

      await here.service.updateTodo(todo.id, { priority: TodoPriority.High });
      await here.engine.sync(list.id);
      expect(patches()).toEqual([{ importance: 'normal' }, { importance: 'high' }]);
      expect(graph.byTitle(remoteListId, 'Pack for Porto')?.['importance']).toBe('high');
    });

    it('ticks, adds and removes steps in To Do to match Orbit', async (): Promise<void> => {
      const todo: Todo = await here.the(list.id);
      await here.service.updateTodo(todo.id, {
        steps: [
          { id: todo.steps[1]?.id, title: 'Charger', isCompleted: true },
          { title: 'Tickets', isCompleted: false },
        ],
      });

      await here.engine.sync(list.id);

      const taskId: unknown = graph.byTitle(remoteListId, 'Pack for Lisbon')?.['id'];
      expect(
        (graph.checklists.get(typeof taskId === 'string' ? taskId : '') ?? []).map(
          (item: GraphChecklistItem): [string, boolean] => [item.displayName, item.isChecked],
        ),
      ).toEqual([
        ['Charger', true],
        ['Tickets', false],
      ]);
    });

    it('deletes in Orbit a to-do deleted in To Do', async (): Promise<void> => {
      const taskId: unknown = graph.byTitle(remoteListId, 'Pack for Lisbon')?.['id'];
      graph.remove(remoteListId, typeof taskId === 'string' ? taskId : '');

      await here.engine.sync(list.id);

      expect(await here.only(list.id)).toBeUndefined();
    });
  });

  describe('Apple Reminders', (): void => {
    let list: TodoList;
    let remoteListId: string;

    beforeEach(async (): Promise<void> => {
      list = await here.service.createList({ name: 'Travel' });
      await here.service.createTodo(list.id, packing);
      remoteListId =
        (await here.engine.link({ listId: list.id, service: TodoSyncService.AppleReminders })).link?.remoteListId ?? '';
    });

    it('carries priority and the flag there and back; steps, repeats and tags stay, as settings say', async (): Promise<void> => {
      const imported: TodoList = await elsewhere.engine.importRemote({
        service: TodoSyncService.AppleReminders,
        remoteListId,
      });

      const back: Todo | undefined = await elsewhere.only(imported.id);
      expect(back).toMatchObject({
        title: 'Pack for Lisbon',
        notes: 'Light jacket',
        due: { date: '2026-12-14' },
        priority: TodoPriority.High,
        isFlagged: true,
        tags: [],
        steps: [],
      });
      expect(back?.repeat).toBeUndefined();
      const limits: string = await limitsOf(TodoSyncService.AppleReminders);
      expect(limits).toContain('Repeats');
      expect(limits).toContain('steps');
      expect(limits).toContain('tags');
    });

    it('takes changes made in Reminders without losing what only Orbit holds', async (): Promise<void> => {
      const reminder: AppleReminder | undefined = reminders.byName(remoteListId, 'Pack for Lisbon');
      clock.advance(60_000);
      reminders.edit(remoteListId, reminder?.id ?? '', { priority: 9, name: 'Pack for Lisbon tonight' });

      await here.engine.sync(list.id);

      const todo: Todo | undefined = await here.only(list.id);
      expect(todo).toMatchObject({ title: 'Pack for Lisbon tonight', priority: TodoPriority.Low, tags: ['travel'] });
      expect(todo?.repeat).toMatchObject({ frequency: RepeatFrequency.Weekly });
      expect(stepsOf(todo)).toEqual([
        ['Passport', true],
        ['Charger', false],
      ]);
    });

    it('writes only the properties that changed', async (): Promise<void> => {
      const todo: Todo = await here.the(list.id);
      reminders.writes.length = 0;

      await here.service.updateTodo(todo.id, { priority: TodoPriority.Medium });
      await here.engine.sync(list.id);

      expect(reminders.writes.map((write: Record<string, unknown>): unknown => write['fields'])).toEqual([
        { priority: 5 },
      ]);
    });

    it('deletes in Orbit a to-do deleted in Reminders', async (): Promise<void> => {
      const reminder: AppleReminder | undefined = reminders.byName(remoteListId, 'Pack for Lisbon');
      reminders.reminders.get(remoteListId)?.delete(reminder?.id ?? '');

      await here.engine.sync(list.id);

      expect(await here.only(list.id)).toBeUndefined();
    });
  });
});
