import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { Todo } from '@shared/todos/todo';
import type { TodoList } from '@shared/todos/todo-list';
import type { TodoSource } from '@shared/todos/todo-source';
import { TodoSourceKind } from '@shared/todos/todo-source-kind';
import { todoDraftSchema } from '@shared/todos/todo-draft-schema';
import { beforeEach, describe, expect, it } from 'vitest';
import * as z from 'zod';

import { ActionRegistry } from '../actions/action-registry';
import { asAccountId } from '../testing/as-account-id';
import { asMessageId } from '../testing/as-message-id';
import { createSilentLogger } from '../testing/create-silent-logger';
import { TodoTestBed } from './testing/todo-test-bed';
import { TodoSourceOpener } from './todo-source-opener';

const fromEmail: TodoSource = {
  kind: TodoSourceKind.Mail,
  accountId: asAccountId('account-pretend'),
  messageId: asMessageId('pretend-message-1'),
  subject: 'Dinner on Saturday?',
  from: 'lena@example.com',
  receivedAt: '2026-11-20T09:00:00.000Z',
};

describe('TodoSourceOpener', (): void => {
  let bed: TodoTestBed;
  let list: TodoList;
  let opened: Array<unknown>;
  let opener: TodoSourceOpener;

  beforeEach(async (): Promise<void> => {
    bed = await TodoTestBed.create();
    list = await bed.service.createList({ name: 'Home' });
    opened = [];
    const registry: ActionRegistry = new ActionRegistry();
    for (const name of ['browser.open-tab', 'mail.show-message']) {
      registry.register<unknown, unknown>({
        name,
        part: name.startsWith('mail') ? OrbitPartName.Mail : OrbitPartName.Browser,
        title: name,
        description: name,
        effect: ActionEffect.Change,
        input: z.unknown(),
        run: async (input: unknown): Promise<unknown> => {
          opened.push({ name, input });
          return Promise.resolve(name === 'mail.show-message' ? { isShown: true } : { tabId: 'tab-1' });
        },
      });
    }
    opener = new TodoSourceOpener(registry, createSilentLogger());
  });

  it('keeps the email a to-do came from, and opens it in Mail', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, { title: 'Reply to Lena', source: fromEmail });
    expect((await bed.service.getTodo(todo.id)).source).toEqual(fromEmail);

    await expect(opener.open((await bed.service.getTodo(todo.id)).source)).resolves.toBe(true);

    expect(opened).toEqual([
      {
        name: 'mail.show-message',
        input: {
          accountId: 'account-pretend',
          messageId: 'pretend-message-1',
          subject: 'Dinner on Saturday?',
          from: 'lena@example.com',
          receivedAt: '2026-11-20T09:00:00.000Z',
        },
      },
    ]);
  });

  it('opens a web page in a browser tab', async (): Promise<void> => {
    await expect(opener.open({ kind: TodoSourceKind.Web, url: 'https://example.com/a', title: 'A' })).resolves.toBe(
      true,
    );
    expect(opened).toEqual([{ name: 'browser.open-tab', input: { url: 'https://example.com/a' } }]);
  });

  it('never opens anything but an email or a web address', async (): Promise<void> => {
    const tampered: ReadonlyArray<unknown> = [
      { kind: TodoSourceKind.Web, url: 'javascript:alert(1)', title: 'x' },
      { kind: TodoSourceKind.Web, url: 'file:///etc/passwd', title: 'x' },
      { kind: TodoSourceKind.Web, url: 'zoommtg://zoom.us/join?confno=1', title: 'x' },
      { kind: 'app', path: '/Applications/Calculator.app' },
      { ...fromEmail, accountId: '../../etc' },
      { ...fromEmail, extra: 'field' },
      'https://example.com/',
      undefined,
    ];
    for (const source of tampered) {
      await expect(opener.open(source)).resolves.toBe(false);
    }
    expect(opened).toEqual([]);
  });

  it('drops a stored link changed outside Orbit, so it opens nothing', async (): Promise<void> => {
    const todo: Todo = await bed.service.createTodo(list.id, {
      title: 'Read later',
      source: { kind: TodoSourceKind.Web, url: 'https://example.com/', title: 'Example' },
    });
    await bed.database.transaction([
      {
        sql: 'UPDATE todos SET source = ? WHERE id = ?',
        parameters: [
          JSON.stringify({ kind: TodoSourceKind.Web, url: 'file:///etc/passwd', title: 'Example' }),
          todo.id,
        ],
      },
    ]);

    const stored: Todo = await bed.service.getTodo(todo.id);

    expect(stored.source).toBeUndefined();
    await expect(opener.open(stored.source)).resolves.toBe(false);
    expect(opened).toEqual([]);
  });

  it('refuses a to-do made with a link to anything else', (): void => {
    expect(
      todoDraftSchema.safeParse({ title: 'x', source: { kind: TodoSourceKind.Web, url: 'file:///x', title: '' } })
        .success,
    ).toBe(false);
    expect(todoDraftSchema.safeParse({ title: 'x', source: fromEmail }).success).toBe(true);
  });

  it('says so when the part that opens it is not there', async (): Promise<void> => {
    const bare: TodoSourceOpener = new TodoSourceOpener(new ActionRegistry(), createSilentLogger());
    await expect(bare.open(fromEmail)).resolves.toBe(false);
    await expect(bare.open({ kind: TodoSourceKind.Web, url: 'https://example.com/', title: '' })).resolves.toBe(false);
  });
});
