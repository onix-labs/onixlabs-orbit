import type { Account } from '@shared/accounts/account';
import { AccountCapability } from '@shared/accounts/account-capability';
import type { AccountId } from '@shared/accounts/account-id';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import type { Todo } from '@shared/todos/todo';
import type { TodoStep } from '@shared/todos/todo-step';
import type { TodoLinkAccount } from '@shared/todos/todo-link-account';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { AccountDirectory } from '../../accounts/account-directory';
import type { RemoteListTarget } from '../sync/remote-list-target';
import type { RemotePull } from '../sync/remote-pull';
import type { RemoteTodo } from '../sync/remote-todo';
import { RemoteTodoMissingError } from '../sync/remote-todo-missing-error';
import { TodoSyncError } from '../sync/todo-sync-error';
import type { TodoProviderAvailability } from '../sync/todo-provider-availability';
import { TodoSyncProvider } from '../sync/todo-sync-provider';
import { TodoSyncUnavailableError } from '../sync/todo-sync-unavailable-error';
import { TodoField } from '../todo-field';
import type { GraphChecklistItem } from './graph-checklist-item';
import { graphChecklistItemSchema } from './graph-checklist-item-schema';
import { GraphError } from './graph-error';
import type { GraphList } from './graph-list';
import { graphListSchema } from './graph-list-schema';
import type { GraphPage } from './graph-page';
import { graphPageSchema } from './graph-page-schema';
import type { GraphResponse } from './graph-response';
import type { GraphTask } from './graph-task';
import { graphTaskSchema } from './graph-task-schema';
import { graphTaskToRemote } from './graph-task-to-remote';
import type { GraphTransport } from './graph-transport';
import { todoToGraphTask } from './todo-to-graph-task';

const graph: string = 'https://graph.microsoft.com/v1.0';
const scopes: ReadonlyArray<string> = ['Tasks.ReadWrite'];
/** Pages followed in one pull, so a broken next link can't loop for ever. */
const maximumPages: number = 200;

/**
 * Microsoft To Do, through Microsoft Graph (`/me/todo/lists`, their tasks and the tasks' delta).
 * Signs in through the account directory mail provides. Microsoft is retiring To Do in 2027; until
 * then this keeps lists in step, and it is the way to bring lists out of it.
 */
export class MicrosoftTodoProvider extends TodoSyncProvider {
  public readonly service: TodoSyncService = TodoSyncService.MicrosoftTodo;
  public readonly label: string = 'Microsoft To Do';
  public readonly isExperimental: boolean = false;
  public readonly needsAccount: boolean = true;
  public readonly fields: ReadonlySet<TodoField> = new Set<TodoField>([
    TodoField.Title,
    TodoField.Notes,
    TodoField.Due,
    TodoField.Reminder,
    TodoField.Repeat,
    TodoField.HighPriority,
    TodoField.Completed,
    TodoField.Tags,
    TodoField.Steps,
  ]);
  public readonly limits: string =
    'To Do’s Important star is Orbit’s high priority; medium and low stay in Orbit, as To Do has only the star. ' +
    'The flag, start dates, due times and sections stay in Orbit too: To Do has nowhere to keep them.';
  public readonly managesRepeats: boolean = true;

  public constructor(
    private readonly accounts: () => AccountDirectory | undefined,
    private readonly transport: GraphTransport,
  ) {
    super();
  }

  public async availability(): Promise<TodoProviderAvailability> {
    const directory: AccountDirectory | undefined = this.accounts();
    if (directory === undefined) {
      return { isAvailable: false, accounts: [], note: 'Connect a Microsoft account in Mail first.' };
    }
    const accounts: ReadonlyArray<TodoLinkAccount> = (await directory.list(AccountCapability.Tasks))
      .filter((account: Account): boolean => account.provider === AccountProvider.Microsoft)
      .map((account: Account): TodoLinkAccount => ({
        id: account.id,
        email: account.email,
        displayName: account.displayName,
      }));
    return {
      isAvailable: accounts.length > 0,
      accounts,
      note:
        accounts.length === 0
          ? 'Connect a Microsoft account with access to To Do in Mail first.'
          : 'Microsoft is retiring To Do in 2027. Orbit keeps its own copy, and Move takes a list to another service.',
    };
  }

  public async listRemoteLists(accountId: AccountId | undefined): Promise<ReadonlyArray<RemoteTodoList>> {
    const lists: Array<RemoteTodoList> = [];
    let url: string | undefined = `${graph}/me/todo/lists`;
    for (let page: number = 0; url !== undefined && page < maximumPages; page++) {
      const body: GraphPage = this.check(graphPageSchema, (await this.call(accountId, 'GET', url)).body);
      for (const item of body.value) {
        const list: ZodSafeParseResult<GraphList> = graphListSchema.safeParse(item);
        if (list.success) {
          lists.push({ id: list.data.id, name: list.data.displayName });
        }
      }
      url = this.followable(body['@odata.nextLink']);
    }
    return lists;
  }

  public async createRemoteList(accountId: AccountId | undefined, name: string): Promise<RemoteTodoList> {
    const response: GraphResponse = await this.call(accountId, 'POST', `${graph}/me/todo/lists`, { displayName: name });
    const list: GraphList = this.check(graphListSchema, response.body);
    return { id: list.id, name: list.displayName };
  }

  public async pull(target: RemoteListTarget, token: string | undefined): Promise<RemotePull> {
    try {
      return await this.pullFrom(target, this.followable(token) ?? this.deltaStart(target));
    } catch (error: unknown) {
      // An expired delta link answers 410 Gone: start again from the beginning, which the merge
      // makes safe (unchanged to-dos merge to themselves).
      if (error instanceof GraphError && error.status === 410 && token !== undefined) {
        return this.pullFrom(target, this.deltaStart(target));
      }
      throw error;
    }
  }

  public async create(target: RemoteListTarget, todo: Todo): Promise<string> {
    const response: GraphResponse = await this.call(
      target.accountId,
      'POST',
      this.tasksUrl(target),
      todoToGraphTask(todo),
    );
    const id: string = this.check(graphTaskSchema, response.body).id;
    await this.writeSteps(target, id, todo.steps, []);
    return id;
  }

  public async update(
    target: RemoteListTarget,
    remoteId: string,
    todo: Todo,
    changed: ReadonlySet<TodoField>,
  ): Promise<void> {
    try {
      const body: Readonly<Record<string, unknown>> = todoToGraphTask(todo, changed);
      if (Object.keys(body).length > 0) {
        await this.call(target.accountId, 'PATCH', this.taskUrl(target, remoteId), body);
      }
      if (changed.has(TodoField.Steps)) {
        await this.writeSteps(target, remoteId, todo.steps, await this.readSteps(target, remoteId));
      }
    } catch (error: unknown) {
      if (error instanceof GraphError && error.status === 404) {
        throw new RemoteTodoMissingError(remoteId, { cause: error });
      }
      throw error;
    }
  }

  public async delete(target: RemoteListTarget, remoteId: string): Promise<void> {
    try {
      await this.call(target.accountId, 'DELETE', this.taskUrl(target, remoteId));
    } catch (error: unknown) {
      if (!(error instanceof GraphError && error.status === 404)) {
        throw error;
      }
    }
  }

  public async deleteRemoteList(target: RemoteListTarget): Promise<void> {
    try {
      await this.call(target.accountId, 'DELETE', `${graph}/me/todo/lists/${encodeURIComponent(target.remoteListId)}`);
    } catch (error: unknown) {
      if (!(error instanceof GraphError && error.status === 404)) {
        throw error;
      }
    }
  }

  private async pullFrom(target: RemoteListTarget, start: string): Promise<RemotePull> {
    const changed: Array<RemoteTodo> = [];
    const deletedIds: Array<string> = [];
    let url: string | undefined = start;
    let nextToken: string | undefined = undefined;
    for (let page: number = 0; url !== undefined && page < maximumPages; page++) {
      const body: GraphPage = this.check(graphPageSchema, (await this.call(target.accountId, 'GET', url)).body);
      for (const item of body.value) {
        const task: ZodSafeParseResult<GraphTask> = graphTaskSchema.safeParse(item);
        if (!task.success) {
          continue;
        }
        if (task.data['@removed'] !== undefined) {
          deletedIds.push(task.data.id);
          continue;
        }
        const steps: ReadonlyArray<GraphChecklistItem> | undefined = await this.readStepsOf(target, task.data.id);
        if (steps !== undefined) {
          changed.push(graphTaskToRemote(task.data, undefined, steps));
        }
      }
      nextToken = this.followable(body['@odata.deltaLink']) ?? nextToken;
      url = this.followable(body['@odata.nextLink']);
    }
    return { changed, deletedIds, nextToken };
  }

  /** A changed task's steps; none if the task went in the meantime (the next delta says so). */
  private async readStepsOf(
    target: RemoteListTarget,
    taskId: string,
  ): Promise<ReadonlyArray<GraphChecklistItem> | undefined> {
    try {
      return await this.readSteps(target, taskId);
    } catch (error: unknown) {
      if (error instanceof GraphError && error.status === 404) {
        return undefined;
      }
      throw error;
    }
  }

  private async readSteps(target: RemoteListTarget, taskId: string): Promise<ReadonlyArray<GraphChecklistItem>> {
    const items: Array<GraphChecklistItem> = [];
    let url: string | undefined = `${this.taskUrl(target, taskId)}/checklistItems`;
    for (let page: number = 0; url !== undefined && page < maximumPages; page++) {
      const body: GraphPage = this.check(graphPageSchema, (await this.call(target.accountId, 'GET', url)).body);
      for (const item of body.value) {
        const step: ZodSafeParseResult<GraphChecklistItem> = graphChecklistItemSchema.safeParse(item);
        if (step.success) {
          items.push(step.data);
        }
      }
      url = this.followable(body['@odata.nextLink']);
    }
    return items;
  }

  /**
   * Makes a task's checklist say what Orbit's steps say, touching only what differs: a step that
   * says the same as one already there is that one (ticked or unticked as needed); the rest of
   * To Do's go, and Orbit's new ones are added.
   */
  private async writeSteps(
    target: RemoteListTarget,
    taskId: string,
    steps: ReadonlyArray<TodoStep>,
    existing: ReadonlyArray<GraphChecklistItem>,
  ): Promise<void> {
    const url: string = `${this.taskUrl(target, taskId)}/checklistItems`;
    const unused: Array<GraphChecklistItem> = [...existing];
    const added: Array<TodoStep> = [];
    for (const step of steps) {
      const index: number = unused.findIndex((item: GraphChecklistItem): boolean => item.displayName === step.title);
      const [match]: Array<GraphChecklistItem> = index === -1 ? [] : unused.splice(index, 1);
      if (match === undefined) {
        added.push(step);
      } else if (match.isChecked !== step.isCompleted) {
        await this.call(target.accountId, 'PATCH', `${url}/${encodeURIComponent(match.id)}`, {
          isChecked: step.isCompleted,
        });
      }
    }
    for (const item of unused) {
      await this.call(target.accountId, 'DELETE', `${url}/${encodeURIComponent(item.id)}`);
    }
    for (const step of added) {
      await this.call(target.accountId, 'POST', url, { displayName: step.title, isChecked: step.isCompleted });
    }
  }

  private taskUrl(target: RemoteListTarget, taskId: string): string {
    return `${this.tasksUrl(target)}/${encodeURIComponent(taskId)}`;
  }

  private deltaStart(target: RemoteListTarget): string {
    return `${this.tasksUrl(target)}/delta`;
  }

  private tasksUrl(target: RemoteListTarget): string {
    return `${graph}/me/todo/lists/${encodeURIComponent(target.remoteListId)}/tasks`;
  }

  // Links Graph hands back are followed only if they lead to Graph, so the access token never
  // goes anywhere else.
  private followable(url: string | undefined): string | undefined {
    return url?.startsWith(`${graph}/`) === true ? url : undefined;
  }

  private async call(
    accountId: AccountId | undefined,
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    url: string,
    body?: unknown,
  ): Promise<GraphResponse> {
    const directory: AccountDirectory | undefined = this.accounts();
    if (directory === undefined || accountId === undefined) {
      throw new TodoSyncUnavailableError('Connect a Microsoft account in Mail first.');
    }
    const accessToken: string = await directory.getAccessToken(accountId, scopes);
    const response: GraphResponse = await this.transport.send({ method, url, accessToken, body });
    if (response.status >= 200 && response.status < 300) {
      return response;
    }
    throw new GraphError(this.describe(response.status), response.status);
  }

  private describe(status: number): string {
    if (status === 401 || status === 403) {
      return 'Microsoft refused access to To Do. Sign in to the account again in Mail.';
    }
    if (status === 404) {
      return 'Microsoft To Do no longer has this list or to-do.';
    }
    if (status === 429 || status >= 500) {
      return 'Microsoft To Do is busy or unavailable. Orbit will try again shortly.';
    }
    return `Microsoft To Do refused the change (status ${String(status)}).`;
  }

  private check<TValue>(schema: ZodType<TValue>, body: unknown): TValue {
    const result: ZodSafeParseResult<TValue> = schema.safeParse(body);
    if (!result.success) {
      throw new TodoSyncError('Microsoft To Do sent something Orbit did not expect.', { cause: result.error });
    }
    return result.data;
  }
}
