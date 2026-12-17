import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import { isAccountId } from '@shared/accounts/is-account-id';
import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import { RepeatFrequency } from '@shared/todos/repeat-frequency';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { Weekday } from '@shared/todos/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { AccountDirectory } from '../../accounts/account-directory';
import type { RemotePull } from '../sync/remote-pull';
import { RemoteTodoMissingError } from '../sync/remote-todo-missing-error';
import { TodoField } from '../todo-field';
import type { TodoProviderAvailability } from '../sync/todo-provider-availability';
import type { GraphRequest } from './graph-request';
import type { GraphResponse } from './graph-response';
import { GraphTransport } from './graph-transport';
import { MicrosoftTodoProvider } from './microsoft-todo-provider';

function toAccountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(`${value} is not an account id.`);
  }
  return value;
}

const accountId: AccountId = toAccountId('account-ms-1');

class FakeDirectory extends AccountDirectory {
  public readonly tokenRequests: Array<ReadonlyArray<string>> = [];

  public async list(_capability?: AccountCapability): Promise<ReadonlyArray<Account>> {
    return Promise.resolve([
      {
        id: accountId,
        provider: AccountProvider.Microsoft,
        email: 'sam@outlook.com',
        displayName: 'Sam',
        capabilities: [AccountCapability.Mail, AccountCapability.Tasks],
      },
    ]);
  }

  public async get(_accountId: AccountId): Promise<Account | undefined> {
    return Promise.resolve(undefined);
  }

  public async getPassword(_accountId: AccountId): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  public async reportPasswordRefused(_accountId: AccountId): Promise<void> {
    await Promise.resolve();
  }

  public async getAccessToken(_accountId: AccountId, scopes: ReadonlyArray<string>): Promise<string> {
    this.tokenRequests.push(scopes);
    return Promise.resolve('token-1');
  }
}

class FakeTransport extends GraphTransport {
  public readonly requests: Array<GraphRequest> = [];
  public readonly answers: Map<string, GraphResponse> = new Map<string, GraphResponse>();

  public async send(request: GraphRequest): Promise<GraphResponse> {
    this.requests.push(request);
    return Promise.resolve(this.answers.get(`${request.method} ${request.url}`) ?? { status: 404, body: undefined });
  }
}

const tasks: string = 'https://graph.microsoft.com/v1.0/me/todo/lists/list-a/tasks';

describe('MicrosoftTodoProvider', (): void => {
  let directory: FakeDirectory;
  let transport: FakeTransport;
  let provider: MicrosoftTodoProvider;

  beforeEach((): void => {
    directory = new FakeDirectory();
    transport = new FakeTransport();
    provider = new MicrosoftTodoProvider((): AccountDirectory => directory, transport);
  });

  it('is unavailable until mail provides accounts, and notes the 2027 retirement', async (): Promise<void> => {
    const without: MicrosoftTodoProvider = new MicrosoftTodoProvider((): undefined => undefined, transport);
    expect((await without.availability()).isAvailable).toBe(false);
    const availability: TodoProviderAvailability = await provider.availability();
    expect(availability).toMatchObject({ isAvailable: true, accounts: [{ id: accountId, email: 'sam@outlook.com' }] });
    expect(availability.note).toContain('2027');
  });

  it('lists lists across pages with a Tasks.ReadWrite token', async (): Promise<void> => {
    transport.answers.set('GET https://graph.microsoft.com/v1.0/me/todo/lists', {
      status: 200,
      body: {
        value: [{ id: 'list-a', displayName: 'Tasks' }],
        '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/todo/lists?$skip=1',
      },
    });
    transport.answers.set('GET https://graph.microsoft.com/v1.0/me/todo/lists?$skip=1', {
      status: 200,
      body: { value: [{ id: 'list-b', displayName: 'Shopping' }, { nonsense: true }] },
    });
    expect(await provider.listRemoteLists(accountId)).toEqual([
      { id: 'list-a', name: 'Tasks' },
      { id: 'list-b', name: 'Shopping' },
    ]);
    expect(directory.tokenRequests[0]).toEqual(['Tasks.ReadWrite']);
    expect(transport.requests[0]?.accessToken).toBe('token-1');
  });

  it('pulls the delta: changed tasks, removed tasks and the next delta link', async (): Promise<void> => {
    transport.answers.set(`GET ${tasks}/delta`, {
      status: 200,
      body: {
        value: [
          {
            id: 'task-1',
            title: 'Renew passport',
            body: { content: '<p>Before <b>March</b></p>', contentType: 'html' },
            importance: 'high',
            status: 'completed',
            dueDateTime: { dateTime: '2026-12-01T00:00:00.0000000', timeZone: 'UTC' },
            isReminderOn: true,
            reminderDateTime: { dateTime: '2026-11-30T09:00:00.0000000', timeZone: 'UTC' },
            completedDateTime: { dateTime: '2026-11-20T08:00:00.0000000', timeZone: 'UTC' },
            recurrence: { pattern: { type: 'weekly', interval: 2, daysOfWeek: ['monday'] } },
            categories: ['Red category'],
            lastModifiedDateTime: '2026-11-20T08:00:01.1234567Z',
          },
          { id: 'task-2', '@removed': { reason: 'deleted' } },
        ],
        '@odata.deltaLink': `${tasks}/delta?$deltatoken=abc`,
      },
    });
    transport.answers.set(`GET ${tasks}/task-1/checklistItems`, {
      status: 200,
      body: { value: [{ id: 'c1', displayName: 'Photos', isChecked: true, createdDateTime: '2026-11-20T08:00:00Z' }] },
    });
    const pull: RemotePull = await provider.pull({ accountId, remoteListId: 'list-a' }, undefined);
    expect(pull.deletedIds).toEqual(['task-2']);
    expect(pull.nextToken).toBe(`${tasks}/delta?$deltatoken=abc`);
    expect(pull.changed).toEqual([
      {
        remoteId: 'task-1',
        updatedAt: '2026-11-20T08:00:01.123Z',
        title: 'Renew passport',
        notes: 'Before March',
        due: { date: '2026-12-01' },
        reminderAt: '2026-11-30T09:00:00.000Z',
        repeat: { frequency: RepeatFrequency.Weekly, interval: 2, weekdays: [Weekday.Monday] },
        isHighPriority: true,
        completedAt: '2026-11-20T08:00:00.000Z',
        tags: ['Red-category'],
        steps: [{ title: 'Photos', isCompleted: true }],
      },
    ]);
  });

  it('never follows a link away from Graph, and starts again when the delta link expired', async (): Promise<void> => {
    transport.answers.set(`GET ${tasks}/delta`, { status: 200, body: { value: [] } });
    await provider.pull({ accountId, remoteListId: 'list-a' }, 'https://evil.example/steal');
    expect(transport.requests.map((request: GraphRequest): string => request.url)).toEqual([`${tasks}/delta`]);
    transport.answers.set(`GET ${tasks}/delta?$deltatoken=old`, { status: 410, body: undefined });
    await provider.pull({ accountId, remoteListId: 'list-a' }, `${tasks}/delta?$deltatoken=old`);
    expect(transport.requests.at(-1)?.url).toBe(`${tasks}/delta`);
  });

  it('writes to-dos as tasks, and reports a task Graph no longer has', async (): Promise<void> => {
    const todo: Todo = {
      id: createTodoId(),
      listId: createTodoListId(),
      title: 'Bins',
      notes: 'Green bin',
      due: { date: '2026-11-23', time: '07:00' },
      reminderAt: '2026-11-23T06:45:00.000Z',
      repeat: { frequency: RepeatFrequency.Monthly, interval: 1, weekdays: [] },
      priority: TodoPriority.High,
      isFlagged: true,
      isArchived: false,
      order: 0,
      steps: [],
      tags: ['home'],
      createdAt: '2026-11-20T08:00:00.000Z',
      updatedAt: '2026-11-20T08:00:00.000Z',
    };
    transport.answers.set(`POST ${tasks}`, { status: 201, body: { id: 'task-9' } });
    expect(await provider.create({ accountId, remoteListId: 'list-a' }, todo)).toBe('task-9');
    expect(transport.requests[0]?.body).toEqual({
      title: 'Bins',
      body: { content: 'Green bin', contentType: 'text' },
      importance: 'high',
      status: 'notStarted',
      dueDateTime: { dateTime: '2026-11-23T00:00:00.0000000', timeZone: 'UTC' },
      isReminderOn: true,
      reminderDateTime: { dateTime: '2026-11-23T06:45:00.000', timeZone: 'UTC' },
      recurrence: {
        pattern: { type: 'absoluteMonthly', interval: 1, dayOfMonth: 23 },
        range: { type: 'noEnd', startDate: '2026-11-23' },
      },
      categories: ['home'],
    });
    await expect(
      provider.update({ accountId, remoteListId: 'list-a' }, 'task-gone', todo, new Set<TodoField>([TodoField.Title])),
    ).rejects.toThrow(RemoteTodoMissingError);
    await expect(provider.delete({ accountId, remoteListId: 'list-a' }, 'task-gone')).resolves.toBeUndefined();
  });

  it('deletes a whole list, and takes one already gone in its stride', async (): Promise<void> => {
    transport.answers.set('DELETE https://graph.microsoft.com/v1.0/me/todo/lists/list-a', {
      status: 204,
      body: undefined,
    });
    await provider.deleteRemoteList({ accountId, remoteListId: 'list-a' });
    expect(transport.requests[0]).toMatchObject({
      method: 'DELETE',
      url: 'https://graph.microsoft.com/v1.0/me/todo/lists/list-a',
    });
    await expect(provider.deleteRemoteList({ accountId, remoteListId: 'gone' })).resolves.toBeUndefined();
  });

  it('refuses an answer that is not what Graph sends', async (): Promise<void> => {
    transport.answers.set(`POST ${tasks}`, { status: 201, body: { title: 'no id' } });
    await expect(provider.createRemoteList(accountId, 'x').catch((): string => 'failed')).resolves.toBe('failed');
  });
});
