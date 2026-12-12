import { createTodoId } from '@shared/todos/create-todo-id';
import { createTodoListId } from '@shared/todos/create-todo-list-id';
import type { Todo } from '@shared/todos/todo';
import { TodoPriority } from '@shared/todos/todo-priority';
import { beforeEach, describe, expect, it } from 'vitest';

import type { RemotePull } from '../sync/remote-pull';
import { RemoteTodoMissingError } from '../sync/remote-todo-missing-error';
import { TodoSyncError } from '../sync/todo-sync-error';
import { TodoField } from '../todo-field';
import { FakeClock } from '../testing/fake-clock';
import { AppleRemindersProvider } from './apple-reminders-provider';
import type { AppleReminder } from './apple-reminder';
import { ExecFileFailedError } from './exec-file-failed-error';
import type { ExecFileOptions } from './exec-file-options';
import type { ExecFileOutput } from './exec-file-output';
import { JxaRunner } from './jxa-runner';
import { OsascriptJxaRunner } from './osascript-jxa-runner';
import { remindersScripts } from './reminders-scripts';

class FakeRunner extends JxaRunner {
  public readonly calls: Array<[string, unknown]> = [];
  public answer: string = '[]';
  public failure: Error | undefined = undefined;

  public async run(script: string, input: unknown): Promise<string> {
    this.calls.push([script, input]);
    if (this.failure !== undefined) {
      throw this.failure;
    }
    return Promise.resolve(this.answer);
  }
}

function reminder(fields: Partial<AppleReminder>): AppleReminder {
  return {
    id: 'x-apple-reminder://1',
    name: 'Milk',
    body: null,
    completed: false,
    completionDate: null,
    dueDate: null,
    allDayDueDate: null,
    remindMeDate: null,
    priority: 0,
    flagged: false,
    modificationDate: '2026-11-20T09:00:00.000Z',
    ...fields,
  };
}

const todo: Todo = {
  id: createTodoId(),
  listId: createTodoListId(),
  title: 'Bins"); app.doShellScript("rm -rf ~',
  notes: 'Green bin',
  due: { date: '2026-11-23' },
  priority: TodoPriority.Medium,
  isFlagged: true,
  isArchived: false,
  order: 0,
  steps: [],
  tags: [],
  createdAt: '2026-11-20T08:00:00.000Z',
  updatedAt: '2026-11-20T08:00:00.000Z',
};

describe('AppleRemindersProvider', (): void => {
  let runner: FakeRunner;
  let clock: FakeClock;
  let provider: AppleRemindersProvider;

  beforeEach((): void => {
    runner = new FakeRunner();
    clock = new FakeClock(new Date('2026-11-20T10:00:00.000Z'));
    provider = new AppleRemindersProvider('darwin', runner, clock);
  });

  it('is experimental, and unavailable away from a Mac', async (): Promise<void> => {
    expect(provider.isExperimental).toBe(true);
    expect((await provider.availability()).isAvailable).toBe(true);
    const linux: AppleRemindersProvider = new AppleRemindersProvider('linux', runner, clock);
    expect(await linux.availability()).toMatchObject({ isAvailable: false });
    await expect(linux.listRemoteLists(undefined)).rejects.toThrow(TodoSyncError);
    expect(runner.calls).toEqual([]);
  });

  it('passes data as input, never inside the script', async (): Promise<void> => {
    runner.answer = JSON.stringify({ missing: false, id: 'x-apple-reminder://2' });
    expect(await provider.create({ remoteListId: 'list-1' }, todo)).toBe('x-apple-reminder://2');
    const [script, input]: [string, unknown] = runner.calls[0] ?? ['', undefined];
    expect(script).toBe(remindersScripts.write);
    expect(script).not.toContain('Bins');
    expect(input).toEqual({
      listId: 'list-1',
      reminderId: null,
      fields: {
        name: todo.title,
        body: 'Green bin',
        priority: 5,
        allDayDueDate: '2026-11-23',
        dueDate: null,
        remindMeDate: null,
        completed: false,
        flagged: true,
      },
    });
  });

  it('deletes a whole list, passing its id as input', async (): Promise<void> => {
    runner.answer = JSON.stringify({ missing: false, id: 'list-1' });
    await provider.deleteRemoteList({ remoteListId: 'list-1"); app.quit("' });
    expect(runner.calls[0]).toEqual([remindersScripts.removeList, { listId: 'list-1"); app.quit("' }]);
  });

  it('pulls reminders, and finds deletions by what it saw last time', async (): Promise<void> => {
    runner.answer = JSON.stringify({
      missing: false,
      reminders: [
        reminder({
          id: 'r1',
          priority: 1,
          allDayDueDate: '2026-11-24',
          completed: true,
          completionDate: '2026-11-20T09:30:00.000Z',
        }),
        reminder({ id: 'r2', name: 'Eggs', priority: 9, body: 'Free range' }),
      ],
    });
    const first: RemotePull = await provider.pull({ remoteListId: 'list-1' }, undefined);
    expect(first.changed).toEqual([
      {
        remoteId: 'r1',
        updatedAt: '2026-11-20T09:00:00.000Z',
        title: 'Milk',
        notes: '',
        due: { date: '2026-11-24' },
        reminderAt: undefined,
        priority: TodoPriority.High,
        isFlagged: false,
        completedAt: '2026-11-20T09:30:00.000Z',
      },
      {
        remoteId: 'r2',
        updatedAt: '2026-11-20T09:00:00.000Z',
        title: 'Eggs',
        notes: 'Free range',
        due: undefined,
        reminderAt: undefined,
        priority: TodoPriority.Low,
        isFlagged: false,
        completedAt: undefined,
      },
    ]);
    clock.advance(60_000);
    runner.answer = JSON.stringify({ missing: false, reminders: [reminder({ id: 'r1' })] });
    const second: RemotePull = await provider.pull({ remoteListId: 'list-1' }, first.nextToken);
    expect(second.deletedIds).toEqual(['r2']);
    expect(second.changed).toEqual([]);
  });

  it('checks what the script printed, and explains a refused permission', async (): Promise<void> => {
    runner.answer = '{"missing": false, "reminders": [{"id": 3}]}';
    await expect(provider.pull({ remoteListId: 'list-1' }, undefined)).rejects.toThrow(TodoSyncError);
    runner.failure = new ExecFileFailedError('failed', 'execution error: Not authorized to send Apple events (-1743)');
    await expect(provider.listRemoteLists(undefined)).rejects.toThrow('Privacy & Security');
  });

  it('reports a reminder that is gone', async (): Promise<void> => {
    runner.answer = JSON.stringify({ missing: true, id: 'r9' });
    await expect(
      provider.update({ remoteListId: 'list-1' }, 'r9', todo, new Set<TodoField>([TodoField.Title])),
    ).rejects.toThrow(RemoteTodoMissingError);
  });

  it('writes only the properties of the fields that changed', async (): Promise<void> => {
    runner.answer = JSON.stringify({ missing: false, id: 'r1' });

    await provider.update(
      { remoteListId: 'list-1' },
      'r1',
      todo,
      new Set<TodoField>([TodoField.Due, TodoField.Priority]),
    );

    expect(runner.calls[0]?.[1]).toEqual({
      listId: 'list-1',
      reminderId: 'r1',
      fields: { priority: 5, allDayDueDate: '2026-11-23', dueDate: null },
    });
  });

  it('says what stays in Orbit, as the list settings show', (): void => {
    expect(provider.fields.has(TodoField.Repeat)).toBe(false);
    expect(provider.fields.has(TodoField.Tags)).toBe(false);
    expect(provider.fields.has(TodoField.Steps)).toBe(false);
    expect(provider.limits).toContain('Repeats, steps, tags');
  });

  it('waits for a second pull to agree before believing a full list has emptied', async (): Promise<void> => {
    runner.answer = JSON.stringify({ missing: false, reminders: [reminder({ id: 'r1' }), reminder({ id: 'r2' })] });
    const first: RemotePull = await provider.pull({ remoteListId: 'list-1' }, undefined);
    runner.answer = JSON.stringify({ missing: false, reminders: [] });

    const blip: RemotePull = await provider.pull({ remoteListId: 'list-1' }, first.nextToken);
    const confirmed: RemotePull = await provider.pull({ remoteListId: 'list-1' }, blip.nextToken);

    expect(blip.deletedIds).toEqual([]);
    expect([...confirmed.deletedIds].sort()).toEqual(['r1', 'r2']);
  });
});

describe('OsascriptJxaRunner', (): void => {
  it('runs osascript for JavaScript directly, with the input as one argument', async (): Promise<void> => {
    const calls: Array<[string, ReadonlyArray<string>, ExecFileOptions]> = [];
    const runner: OsascriptJxaRunner = new OsascriptJxaRunner(
      async (file: string, args: ReadonlyArray<string>, options: ExecFileOptions): Promise<ExecFileOutput> => {
        calls.push([file, args, options]);
        return Promise.resolve({ stdout: '[]', stderr: '' });
      },
    );
    await expect(runner.run('function run(argv) { return "[]"; }', { name: 'a "b"' })).resolves.toBe('[]');
    expect(calls[0]?.[0]).toBe('/usr/bin/osascript');
    expect(calls[0]?.[1]).toEqual([
      '-l',
      'JavaScript',
      '-e',
      'function run(argv) { return "[]"; }',
      '{"name":"a \\"b\\""}',
    ]);
  });
});
