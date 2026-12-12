import type { AccountId } from '@shared/accounts/account-id';
import { localDateOf } from '@shared/todos/local-date-of';
import type { RemoteTodoList } from '@shared/todos/remote-todo-list';
import { remoteTodoListSchema } from '@shared/todos/remote-todo-list-schema';
import type { Todo } from '@shared/todos/todo';
import type { TodoDue } from '@shared/todos/todo-due';
import { TodoPriority } from '@shared/todos/todo-priority';
import { TodoSyncService } from '@shared/todos/todo-sync-service';
import { zonedTimeToInstant } from '@shared/todos/zoned-time-to-instant';
import type { ZodSafeParseResult, ZodType } from 'zod';

import type { Clock } from '../clock/clock';
import type { RemoteListTarget } from '../sync/remote-list-target';
import type { RemotePull } from '../sync/remote-pull';
import type { RemoteTodo } from '../sync/remote-todo';
import { RemoteTodoMissingError } from '../sync/remote-todo-missing-error';
import { TodoSyncError } from '../sync/todo-sync-error';
import type { TodoProviderAvailability } from '../sync/todo-provider-availability';
import { TodoSyncProvider } from '../sync/todo-sync-provider';
import { TodoField } from '../todo-field';
import { appleListsOutputSchema } from './apple-lists-output-schema';
import type { ApplePullOutput } from './apple-pull-output';
import { applePullOutputSchema } from './apple-pull-output-schema';
import type { ApplePullToken } from './apple-pull-token';
import { applePullTokenSchema } from './apple-pull-token-schema';
import type { AppleReminder } from './apple-reminder';
import type { AppleWriteOutput } from './apple-write-output';
import { appleWriteOutputSchema } from './apple-write-output-schema';
import { ExecFileFailedError } from './exec-file-failed-error';
import type { JxaRunner } from './jxa-runner';
import { remindersScripts } from './reminders-scripts';

/**
 * Apple Reminders on this Mac, through JavaScript for Automation. Experimental: the scripting route
 * needs no signed helper, but macOS asks the user once to allow it, and Reminders' scripting
 * dictionary has no repeats, subtasks or tags (only EventKit, from a signed native helper, reaches
 * those). Lists reach the user's iPhone through iCloud.
 */
export class AppleRemindersProvider extends TodoSyncProvider {
  public readonly service: TodoSyncService = TodoSyncService.AppleReminders;
  public readonly label: string = 'Apple Reminders';
  public readonly isExperimental: boolean = true;
  public readonly needsAccount: boolean = false;
  public readonly fields: ReadonlySet<TodoField> = new Set<TodoField>([
    TodoField.Title,
    TodoField.Notes,
    TodoField.Due,
    TodoField.Reminder,
    TodoField.Priority,
    TodoField.Flagged,
    TodoField.Completed,
  ]);
  public readonly limits: string =
    'Repeats, steps, tags, start dates and sections stay in Orbit: Reminders can’t be given them from ' +
    'another app this way. A repeating to-do goes to Reminders once, and Orbit makes the next one.';
  public readonly managesRepeats: boolean = false;

  public constructor(
    private readonly platform: string,
    private readonly runner: JxaRunner,
    private readonly clock: Clock,
  ) {
    super();
  }

  public async availability(): Promise<TodoProviderAvailability> {
    return Promise.resolve(
      this.platform === 'darwin'
        ? {
            isAvailable: true,
            accounts: [],
            note: 'Experimental. macOS asks once for permission to control Reminders.',
          }
        : { isAvailable: false, accounts: [], note: 'Apple Reminders can only be linked on a Mac.' },
    );
  }

  public async listRemoteLists(_accountId: AccountId | undefined): Promise<ReadonlyArray<RemoteTodoList>> {
    return this.run(remindersScripts.lists, {}, appleListsOutputSchema);
  }

  public async createRemoteList(_accountId: AccountId | undefined, name: string): Promise<RemoteTodoList> {
    return this.run(remindersScripts.createList, { name }, remoteTodoListSchema);
  }

  public async pull(target: RemoteListTarget, token: string | undefined): Promise<RemotePull> {
    const output: ApplePullOutput = await this.run(
      remindersScripts.pull,
      { listId: target.remoteListId },
      applePullOutputSchema,
    );
    if (output.missing) {
      throw new TodoSyncError('The Apple Reminders list is gone. Unlink this list, or move it to another service.');
    }
    const previous: ApplePullToken | undefined = this.readToken(token);
    if (
      output.reminders.length === 0 &&
      previous !== undefined &&
      previous.ids.length > 1 &&
      previous.isEmptyUnconfirmed !== true
    ) {
      return { changed: [], deletedIds: [], nextToken: JSON.stringify({ ...previous, isEmptyUnconfirmed: true }) };
    }
    const seen: ReadonlySet<string> = new Set<string>(previous?.ids ?? []);
    const current: ReadonlySet<string> = new Set<string>(
      output.reminders.map((reminder: AppleReminder): string => reminder.id),
    );
    const pulledAt: string = this.clock.now().toISOString();
    const changed: ReadonlyArray<RemoteTodo> = output.reminders
      .filter(
        (reminder: AppleReminder): boolean =>
          previous === undefined ||
          !seen.has(reminder.id) ||
          (reminder.modificationDate ?? pulledAt) >= previous.pulledAt,
      )
      .map((reminder: AppleReminder): RemoteTodo => this.toRemote(reminder, pulledAt));
    return {
      changed,
      deletedIds: [...seen].filter((id: string): boolean => !current.has(id)),
      presentIds: [...current],
      nextToken: JSON.stringify({ pulledAt, ids: [...current] }),
    };
  }

  public async create(target: RemoteListTarget, todo: Todo): Promise<string> {
    const output: AppleWriteOutput = await this.write(target, undefined, todo, this.fields);
    return output.id;
  }

  public async update(
    target: RemoteListTarget,
    remoteId: string,
    todo: Todo,
    changed: ReadonlySet<TodoField>,
  ): Promise<void> {
    const output: AppleWriteOutput = await this.write(target, remoteId, todo, changed);
    if (output.missing) {
      throw new RemoteTodoMissingError(remoteId);
    }
  }

  public async delete(target: RemoteListTarget, remoteId: string): Promise<void> {
    await this.run(
      remindersScripts.remove,
      { listId: target.remoteListId, reminderId: remoteId },
      appleWriteOutputSchema,
    );
  }

  public async deleteRemoteList(target: RemoteListTarget): Promise<void> {
    await this.run(remindersScripts.removeList, { listId: target.remoteListId }, appleWriteOutputSchema);
  }

  private async write(
    target: RemoteListTarget,
    remoteId: string | undefined,
    todo: Todo,
    fields: ReadonlySet<TodoField>,
  ): Promise<AppleWriteOutput> {
    return this.run(
      remindersScripts.write,
      { listId: target.remoteListId, reminderId: remoteId ?? null, fields: this.toAppleFields(todo, fields) },
      appleWriteOutputSchema,
    );
  }

  /** The reminder's properties for the fields asked for; the script sets only these. */
  private toAppleFields(todo: Todo, fields: ReadonlySet<TodoField>): Readonly<Record<string, unknown>> {
    const timed: TodoDue | undefined = todo.due?.time === undefined ? undefined : todo.due;
    const properties: Record<string, unknown> = {};
    if (fields.has(TodoField.Title)) {
      properties['name'] = todo.title;
    }
    if (fields.has(TodoField.Notes)) {
      properties['body'] = todo.notes;
    }
    if (fields.has(TodoField.Priority)) {
      properties['priority'] = this.toApplePriority(todo.priority);
    }
    if (fields.has(TodoField.Due)) {
      properties['allDayDueDate'] = todo.due !== undefined && todo.due.time === undefined ? todo.due.date : null;
      properties['dueDate'] =
        timed?.time === undefined ? null : zonedTimeToInstant(timed.date, timed.time, timed.timeZone).toISOString();
    }
    if (fields.has(TodoField.Reminder)) {
      properties['remindMeDate'] = todo.reminderAt ?? null;
    }
    if (fields.has(TodoField.Completed)) {
      properties['completed'] = todo.completedAt !== undefined;
    }
    if (fields.has(TodoField.Flagged)) {
      properties['flagged'] = todo.isFlagged;
    }
    return properties;
  }

  private toRemote(reminder: AppleReminder, pulledAt: string): RemoteTodo {
    const updatedAt: string = reminder.modificationDate ?? pulledAt;
    return {
      remoteId: reminder.id,
      updatedAt,
      title: reminder.name,
      notes: reminder.body ?? '',
      due: this.toDue(reminder),
      reminderAt: reminder.remindMeDate ?? undefined,
      priority: this.toOrbitPriority(reminder.priority),
      isFlagged: reminder.flagged ?? false,
      completedAt: reminder.completed ? (reminder.completionDate ?? updatedAt) : undefined,
    };
  }

  // A timed due date is read on this Mac's own clock, which is also the one Reminders shows.
  private toDue(reminder: AppleReminder): TodoDue | undefined {
    if (reminder.allDayDueDate !== null) {
      return { date: reminder.allDayDueDate };
    }
    if (reminder.dueDate === null) {
      return undefined;
    }
    const due: Date = new Date(reminder.dueDate);
    const time: string = `${String(due.getHours()).padStart(2, '0')}:${String(due.getMinutes()).padStart(2, '0')}`;
    return { date: localDateOf(due), time };
  }

  private toOrbitPriority(priority: number): TodoPriority {
    if (priority === 0) {
      return TodoPriority.None;
    }
    if (priority < 5) {
      return TodoPriority.High;
    }
    return priority === 5 ? TodoPriority.Medium : TodoPriority.Low;
  }

  private toApplePriority(priority: TodoPriority): number {
    switch (priority) {
      case TodoPriority.None:
        return 0;
      case TodoPriority.High:
        return 1;
      case TodoPriority.Medium:
        return 5;
      case TodoPriority.Low:
        return 9;
    }
  }

  private readToken(token: string | undefined): ApplePullToken | undefined {
    if (token === undefined) {
      return undefined;
    }
    try {
      const parsed: ZodSafeParseResult<ApplePullToken> = applePullTokenSchema.safeParse(JSON.parse(token));
      return parsed.success ? parsed.data : undefined;
    } catch {
      return undefined;
    }
  }

  private async run<TValue>(script: string, input: unknown, schema: ZodType<TValue>): Promise<TValue> {
    if (this.platform !== 'darwin') {
      throw new TodoSyncError('Apple Reminders can only be linked on a Mac.');
    }
    let output: string;
    try {
      output = await this.runner.run(script, input);
    } catch (error: unknown) {
      throw new TodoSyncError(this.describe(error), { cause: error });
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(output);
    } catch (error: unknown) {
      throw new TodoSyncError('Apple Reminders sent something Orbit did not expect.', { cause: error });
    }
    const checked: ZodSafeParseResult<TValue> = schema.safeParse(parsed);
    if (!checked.success) {
      throw new TodoSyncError('Apple Reminders sent something Orbit did not expect.', { cause: checked.error });
    }
    return checked.data;
  }

  private describe(error: unknown): string {
    const stderr: string = error instanceof ExecFileFailedError ? error.stderr : '';
    if (stderr.includes('-1743')) {
      return 'macOS has not allowed Orbit to control Reminders. Allow it in System Settings › Privacy & Security › Automation.';
    }
    return 'Apple Reminders did not answer. Is it installed and signed in to iCloud?';
  }
}
