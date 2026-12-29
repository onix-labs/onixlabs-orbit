import * as z from 'zod';
import type { ZodSafeParseResult } from 'zod';

import type { AppleReminder } from '../apple/apple-reminder';
import { JxaRunner } from '../apple/jxa-runner';
import { remindersScripts } from '../apple/reminders-scripts';
import type { FakeClock } from './fake-clock';

const inputSchema: z.ZodType<Record<string, unknown>> = z.record(z.string(), z.unknown());

/**
 * Apple Reminders held in memory, standing in for `osascript`: it answers each of Orbit's scripts
 * as Reminders would, with the properties its scripting dictionary has and no others (no repeats,
 * subtasks or tags). A write sets only the properties it names, as the real script does.
 */
export class FakeReminders extends JxaRunner {
  public readonly lists: Map<string, string> = new Map<string, string>();
  /** Every reminder, by list then id. */
  public readonly reminders: Map<string, Map<string, AppleReminder>> = new Map<string, Map<string, AppleReminder>>();
  /** The input of each write, in order. */
  public readonly writes: Array<Record<string, unknown>> = [];
  private nextId: number = 1;

  public constructor(private readonly clock: FakeClock) {
    super();
  }

  public async run(script: string, input: unknown): Promise<string> {
    const parsed: ZodSafeParseResult<Record<string, unknown>> = inputSchema.safeParse(input);
    return Promise.resolve(JSON.stringify(this.answer(script, parsed.success ? parsed.data : {})));
  }

  /** Changes a reminder as Reminders on an iPhone would. */
  public edit(listId: string, reminderId: string, fields: Partial<AppleReminder>): void {
    const current: AppleReminder | undefined = this.reminders.get(listId)?.get(reminderId);
    if (current !== undefined) {
      this.reminders.get(listId)?.set(reminderId, { ...current, ...fields, modificationDate: this.now() });
    }
  }

  public byName(listId: string, name: string): AppleReminder | undefined {
    return [...(this.reminders.get(listId)?.values() ?? [])].find(
      (reminder: AppleReminder): boolean => reminder.name === name,
    );
  }

  private answer(script: string, input: Record<string, unknown>): unknown {
    const listId: string = typeof input['listId'] === 'string' ? input['listId'] : '';
    const list: Map<string, AppleReminder> | undefined = this.reminders.get(listId);
    switch (script) {
      case remindersScripts.lists:
        return [...this.lists.entries()].map(([id, name]: [string, string]): Record<string, unknown> => ({ id, name }));
      case remindersScripts.createList: {
        const id: string = `list-${String(this.nextId++)}`;
        const name: string = typeof input['name'] === 'string' ? input['name'] : '';
        this.lists.set(id, name);
        this.reminders.set(id, new Map<string, AppleReminder>());
        return { id, name };
      }
      case remindersScripts.pull:
        return list === undefined
          ? { missing: true, reminders: [] }
          : { missing: false, reminders: [...list.values()] };
      case remindersScripts.write:
        return this.write(list, input);
      case remindersScripts.remove: {
        const reminderId: string = typeof input['reminderId'] === 'string' ? input['reminderId'] : '';
        list?.delete(reminderId);
        return { missing: false, id: reminderId };
      }
      default:
        throw new Error('Reminders was sent a script it does not know.');
    }
  }

  private write(list: Map<string, AppleReminder> | undefined, input: Record<string, unknown>): unknown {
    if (list === undefined) {
      throw new Error('The Reminders list is missing.');
    }
    this.writes.push(input);
    const fieldsResult: ZodSafeParseResult<Record<string, unknown>> = inputSchema.safeParse(input['fields']);
    const fields: Record<string, unknown> = fieldsResult.success ? fieldsResult.data : {};
    const requested: unknown = input['reminderId'];
    const id: string = typeof requested === 'string' ? requested : `x-apple-reminder://${String(this.nextId++)}`;
    const current: AppleReminder | undefined = list.get(id);
    if (typeof requested === 'string' && current === undefined) {
      return { missing: true, id };
    }
    let next: AppleReminder = current ?? {
      id,
      name: '',
      body: null,
      completed: false,
      completionDate: null,
      dueDate: null,
      allDayDueDate: null,
      remindMeDate: null,
      priority: 0,
      flagged: false,
      modificationDate: null,
    };
    const text: (value: unknown) => string | null = (value: unknown): string | null =>
      typeof value === 'string' && value !== '' ? value : null;
    if ('name' in fields) {
      next = { ...next, name: text(fields['name']) ?? '' };
    }
    if ('body' in fields) {
      next = { ...next, body: text(fields['body']) };
    }
    if ('priority' in fields) {
      next = { ...next, priority: typeof fields['priority'] === 'number' ? fields['priority'] : 0 };
    }
    if ('dueDate' in fields) {
      next = { ...next, allDayDueDate: text(fields['allDayDueDate']), dueDate: text(fields['dueDate']) };
    }
    if ('remindMeDate' in fields) {
      next = { ...next, remindMeDate: text(fields['remindMeDate']) };
    }
    if ('completed' in fields) {
      const completed: boolean = fields['completed'] === true;
      next = { ...next, completed, completionDate: completed ? (next.completionDate ?? this.now()) : null };
    }
    if ('flagged' in fields) {
      next = { ...next, flagged: fields['flagged'] === true };
    }
    list.set(id, { ...next, modificationDate: this.now() });
    return { missing: false, id };
  }

  private now(): string {
    return this.clock.now().toISOString();
  }
}
