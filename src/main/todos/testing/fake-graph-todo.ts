import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { GraphChecklistItem } from '../microsoft/graph-checklist-item';
import type { GraphRequest } from '../microsoft/graph-request';
import type { GraphResponse } from '../microsoft/graph-response';
import { GraphTransport } from '../microsoft/graph-transport';
import type { FakeClock } from './fake-clock';

const root: string = 'https://graph.microsoft.com/v1.0/';
const bodySchema: z.ZodType<Record<string, unknown>> = z.record(z.string(), z.unknown());

/**
 * Microsoft To Do held in memory, answering the Graph requests Orbit makes: lists, tasks, their
 * delta and their checklist items. A PATCH changes only what it names, as Graph's does, and a
 * change to a task's checklist counts as a change to the task.
 */
export class FakeGraphTodo extends GraphTransport {
  public readonly requests: Array<GraphRequest> = [];
  /** Every task, by list then id, as Graph would send it. */
  public readonly tasks: Map<string, Map<string, Record<string, unknown>>> = new Map<
    string,
    Map<string, Record<string, unknown>>
  >();
  public readonly checklists: Map<string, Array<GraphChecklistItem>> = new Map<string, Array<GraphChecklistItem>>();
  private readonly lists: Map<string, string> = new Map<string, string>();
  private readonly changedAt: Map<string, number> = new Map<string, number>();
  private readonly removed: Array<[string, string, number]> = [];
  private sequence: number = 0;
  private nextId: number = 1;

  public constructor(private readonly clock: FakeClock) {
    super();
  }

  public async send(request: GraphRequest): Promise<GraphResponse> {
    this.requests.push(request);
    return Promise.resolve(this.answer(request));
  }

  /** Changes a task as To Do on a phone would. */
  public edit(listId: string, taskId: string, fields: Record<string, unknown>): void {
    const task: Record<string, unknown> | undefined = this.tasks.get(listId)?.get(taskId);
    if (task !== undefined) {
      this.touch(listId, taskId, { ...task, ...fields });
    }
  }

  /** Ticks or adds a step as To Do on a phone would. */
  public setStep(listId: string, taskId: string, displayName: string, isChecked: boolean): void {
    const items: Array<GraphChecklistItem> = this.checklists.get(taskId) ?? [];
    const index: number = items.findIndex((item: GraphChecklistItem): boolean => item.displayName === displayName);
    const item: GraphChecklistItem = {
      id: index === -1 ? this.newId('step') : (items[index]?.id ?? ''),
      displayName,
      isChecked,
    };
    this.checklists.set(
      taskId,
      index === -1
        ? [...items, item]
        : items.map((old: GraphChecklistItem, at: number): GraphChecklistItem => (at === index ? item : old)),
    );
    this.bump(listId, taskId);
  }

  /** Deletes a task as To Do on a phone would. */
  public remove(listId: string, taskId: string): void {
    this.tasks.get(listId)?.delete(taskId);
    this.checklists.delete(taskId);
    this.removed.push([listId, taskId, ++this.sequence]);
  }

  public byTitle(listId: string, title: string): Record<string, unknown> | undefined {
    return [...(this.tasks.get(listId)?.values() ?? [])].find(
      (task: Record<string, unknown>): boolean => task['title'] === title,
    );
  }

  private answer(request: GraphRequest): GraphResponse {
    if (!request.url.startsWith(root)) {
      return { status: 400, body: undefined };
    }
    const [path = '', query = '']: Array<string> = request.url.slice(root.length).split('?');
    const parts: Array<string> = path.split('/').map((part: string): string => decodeURIComponent(part));
    const body: Record<string, unknown> = this.bodyOf(request.body);
    if (parts.join('/') === 'me/todo/lists') {
      return request.method === 'POST' ? this.createList(body) : this.listLists();
    }
    const [, , , listId = '', tasks, taskId, checklist, itemId]: Array<string> = parts;
    const listTasks: Map<string, Record<string, unknown>> | undefined = this.tasks.get(listId);
    if (listTasks === undefined || tasks !== 'tasks') {
      return { status: 404, body: undefined };
    }
    if (taskId === undefined) {
      return request.method === 'POST' ? this.createTask(listId, body) : { status: 405, body: undefined };
    }
    if (taskId === 'delta') {
      return this.delta(listId, query);
    }
    const task: Record<string, unknown> | undefined = listTasks.get(taskId);
    if (task === undefined) {
      return { status: 404, body: undefined };
    }
    if (checklist === 'checklistItems') {
      return this.checklist(request.method, listId, taskId, itemId, body);
    }
    if (request.method === 'PATCH') {
      this.touch(listId, taskId, { ...task, ...body });
      return { status: 200, body: listTasks.get(taskId) };
    }
    if (request.method === 'DELETE') {
      this.remove(listId, taskId);
      return { status: 204, body: undefined };
    }
    return { status: 200, body: task };
  }

  private listLists(): GraphResponse {
    return {
      status: 200,
      body: {
        value: [...this.lists.entries()].map(([id, displayName]: [string, string]): Record<string, unknown> => ({
          id,
          displayName,
        })),
      },
    };
  }

  private createList(body: Record<string, unknown>): GraphResponse {
    const id: string = this.newId('list');
    const displayName: string = typeof body['displayName'] === 'string' ? body['displayName'] : '';
    this.lists.set(id, displayName);
    this.tasks.set(id, new Map<string, Record<string, unknown>>());
    return { status: 201, body: { id, displayName } };
  }

  private createTask(listId: string, body: Record<string, unknown>): GraphResponse {
    const id: string = this.newId('task');
    this.touch(listId, id, { importance: 'normal', status: 'notStarted', categories: [], ...body, id });
    return { status: 201, body: this.tasks.get(listId)?.get(id) };
  }

  private delta(listId: string, query: string): GraphResponse {
    const since: number = Number(new URLSearchParams(query).get('$deltatoken') ?? '0');
    const changed: Array<Record<string, unknown>> = [...(this.tasks.get(listId)?.values() ?? [])].filter(
      (task: Record<string, unknown>): boolean => (this.changedAt.get(String(task['id'])) ?? 0) > since,
    );
    const gone: Array<Record<string, unknown>> = this.removed
      .filter(([list, , at]: [string, string, number]): boolean => list === listId && at > since)
      .map(([, id]: [string, string, number]): Record<string, unknown> => ({ id, '@removed': { reason: 'deleted' } }));
    return {
      status: 200,
      body: {
        value: [...changed, ...gone],
        '@odata.deltaLink': `${root}me/todo/lists/${encodeURIComponent(listId)}/tasks/delta?$deltatoken=${String(this.sequence)}`,
      },
    };
  }

  private checklist(
    method: GraphRequest['method'],
    listId: string,
    taskId: string,
    itemId: string | undefined,
    body: Record<string, unknown>,
  ): GraphResponse {
    const items: Array<GraphChecklistItem> = this.checklists.get(taskId) ?? [];
    if (method === 'GET') {
      return { status: 200, body: { value: items } };
    }
    if (method === 'POST') {
      const item: GraphChecklistItem = {
        id: this.newId('step'),
        displayName: typeof body['displayName'] === 'string' ? body['displayName'] : '',
        isChecked: body['isChecked'] === true,
      };
      this.checklists.set(taskId, [...items, item]);
      this.bump(listId, taskId);
      return { status: 201, body: item };
    }
    const index: number = items.findIndex((item: GraphChecklistItem): boolean => item.id === itemId);
    const current: GraphChecklistItem | undefined = items[index];
    if (current === undefined) {
      return { status: 404, body: undefined };
    }
    const next: Array<GraphChecklistItem> =
      method === 'DELETE'
        ? items.filter((item: GraphChecklistItem): boolean => item !== current)
        : items.map((item: GraphChecklistItem): GraphChecklistItem =>
            item === current ? { ...current, isChecked: body['isChecked'] === true } : item,
          );
    this.checklists.set(taskId, next);
    this.bump(listId, taskId);
    return { status: method === 'DELETE' ? 204 : 200, body: undefined };
  }

  private touch(listId: string, taskId: string, task: Record<string, unknown>): void {
    this.tasks.get(listId)?.set(taskId, { ...task, lastModifiedDateTime: this.clock.now().toISOString() });
    this.changedAt.set(taskId, ++this.sequence);
  }

  private bump(listId: string, taskId: string): void {
    const task: Record<string, unknown> | undefined = this.tasks.get(listId)?.get(taskId);
    if (task !== undefined) {
      this.touch(listId, taskId, task);
    }
  }

  private bodyOf(body: unknown): Record<string, unknown> {
    const parsed: ZodSafeParseResult<Record<string, unknown>> = bodySchema.safeParse(body);
    return parsed.success ? parsed.data : {};
  }

  private newId(kind: string): string {
    return `${kind}-${String(this.nextId++)}`;
  }
}
