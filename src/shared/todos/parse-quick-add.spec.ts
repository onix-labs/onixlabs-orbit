import { describe, expect, it } from 'vitest';

import { parseQuickAdd } from './parse-quick-add';
import { QuickAddReminderKind } from './quick-add-reminder-kind';
import { quickAddReminderAt } from './quick-add-reminder-at';
import type { TodoDue } from './todo-due';
import type { QuickAddResult } from './quick-add-result';
import { RepeatFrequency } from './repeat-frequency';
import { TodoPriority } from './todo-priority';
import { Weekday } from './weekday';

// Friday 20 November 2026, 10:00 on the computer's clock.
const now: Date = new Date(2026, 10, 20, 10, 0);

describe('parseQuickAdd', (): void => {
  it('keeps a plain line as the title', (): void => {
    expect(parseQuickAdd('Buy milk', now)).toEqual({
      title: 'Buy milk',
      due: undefined,
      repeat: undefined,
      priority: undefined,
      isFlagged: false,
      tags: [],
      reminder: undefined,
      list: undefined,
    });
  });

  it('reads a /list token naming one of the lists', (): void => {
    const lists: ReadonlyArray<string> = ['Work', 'Shopping', 'Shopping list'];
    expect(parseQuickAdd('Send slides /work tomorrow', now, lists)).toMatchObject({
      title: 'Send slides',
      list: 'Work',
      due: { date: '2026-11-21' },
    });
    expect(parseQuickAdd('Eggs /Shopping list', now, lists)).toMatchObject({ title: 'Eggs', list: 'Shopping list' });
    expect(parseQuickAdd('Eggs /shopping-list', now, lists)).toMatchObject({ title: 'Eggs', list: 'Shopping list' });
    expect(parseQuickAdd('Eggs /Shopping today', now, lists)).toMatchObject({ title: 'Eggs', list: 'Shopping' });
  });

  it('leaves a slash that names no list in the title', (): void => {
    expect(parseQuickAdd('Clean /tmp folder', now, ['Work'])).toMatchObject({
      title: 'Clean /tmp folder',
      list: undefined,
    });
    expect(parseQuickAdd('Read either/or /', now, ['Work']).title).toBe('Read either/or /');
    expect(parseQuickAdd('Send slides /work', now).list).toBeUndefined();
  });

  it('reads tomorrow 5pm, a priority and tags', (): void => {
    const result: QuickAddResult = parseQuickAdd('Call mum tomorrow 5pm !high #family #phone', now);
    expect(result.title).toBe('Call mum');
    expect(result.due).toEqual({ date: '2026-11-21', time: '17:00' });
    expect(result.priority).toBe(TodoPriority.High);
    expect(result.tags).toEqual(['family', 'phone']);
  });

  it('reads every monday as a weekly repeat starting on the next monday', (): void => {
    const result: QuickAddResult = parseQuickAdd('Bins out every monday', now);
    expect(result.title).toBe('Bins out');
    expect(result.repeat).toEqual({ frequency: RepeatFrequency.Weekly, interval: 1, weekdays: [Weekday.Monday] });
    expect(result.due).toEqual({ date: '2026-11-23', time: undefined });
  });

  it('reads every 2 weeks and every mon and thu', (): void => {
    expect(parseQuickAdd('Water plants every 2 weeks', now).repeat).toEqual({
      frequency: RepeatFrequency.Weekly,
      interval: 2,
      weekdays: [],
    });
    expect(parseQuickAdd('Gym every mon and thu', now).repeat?.weekdays).toEqual([Weekday.Monday, Weekday.Thursday]);
  });

  it('drops the little word before a day', (): void => {
    expect(parseQuickAdd('Dentist on friday at 9:30am', now)).toMatchObject({
      title: 'Dentist',
      due: { date: '2026-11-20', time: '09:30' },
    });
  });

  it('reads next weekday, in N days and named dates', (): void => {
    expect(parseQuickAdd('Report next friday', now).due?.date).toBe('2026-11-27');
    expect(parseQuickAdd('Renew in 3 days', now).due?.date).toBe('2026-11-23');
    expect(parseQuickAdd('Party 25 dec', now).due?.date).toBe('2026-12-25');
    expect(parseQuickAdd('Party dec 25th 2027', now).due?.date).toBe('2027-12-25');
    expect(parseQuickAdd('Tax 31/1', now).due?.date).toBe('2027-01-31');
    expect(parseQuickAdd('Trip 2027-03-04', now).due?.date).toBe('2027-03-04');
  });

  it('leaves ordinary words that look like short day names alone', (): void => {
    expect(parseQuickAdd('Buy sun cream', now)).toMatchObject({ title: 'Buy sun cream', due: undefined });
    expect(parseQuickAdd('Buy 2 apples', now).title).toBe('Buy 2 apples');
  });

  it('puts a time that has passed today on tomorrow', (): void => {
    expect(parseQuickAdd('Stretch 8am', now).due).toEqual({ date: '2026-11-21', time: '08:00' });
    expect(parseQuickAdd('Stretch 17:45', now).due).toEqual({ date: '2026-11-20', time: '17:45' });
  });

  it('reads the flag and keeps the whole line when nothing else is left', (): void => {
    expect(parseQuickAdd('Taxes !flag', now)).toMatchObject({ title: 'Taxes', isFlagged: true });
    expect(parseQuickAdd('tomorrow', now).title).toBe('tomorrow');
  });

  it('reads “remind me at” as the reminder’s time, never the due time', (): void => {
    const result: QuickAddResult = parseQuickAdd('Call mum tomorrow 5pm remind me at 4', now);
    expect(result.title).toBe('Call mum');
    expect(result.due).toEqual({ date: '2026-11-21', time: '17:00' });
    expect(result.reminder).toEqual({ kind: QuickAddReminderKind.At, time: '16:00' });
    expect(parseQuickAdd('Bins remind me 9:30am', now).reminder).toEqual({
      kind: QuickAddReminderKind.At,
      time: '09:30',
    });
    expect(parseQuickAdd('Bins remind me at 8', now).reminder?.time).toBe('08:00');
    expect(parseQuickAdd('Bins remind me at 18:15', now).reminder?.time).toBe('18:15');
  });

  it('reads reminders before the due time, in a while, and none', (): void => {
    expect(parseQuickAdd('Dentist friday 3pm remind me 1 hour before', now)).toMatchObject({
      title: 'Dentist',
      due: { date: '2026-11-20', time: '15:00' },
      reminder: { kind: QuickAddReminderKind.Before, minutes: 60 },
    });
    expect(parseQuickAdd('Dentist remind me an hour before', now).reminder?.minutes).toBe(60);
    expect(parseQuickAdd('Flight remind me 2 days before', now).reminder?.minutes).toBe(2880);
    expect(parseQuickAdd('Tea remind me in 20 minutes', now)).toMatchObject({
      title: 'Tea',
      reminder: { kind: QuickAddReminderKind.In, minutes: 20 },
    });
    expect(parseQuickAdd('Quiet one tomorrow 9am no reminder', now)).toMatchObject({
      title: 'Quiet one',
      reminder: { kind: QuickAddReminderKind.None },
    });
  });

  it('leaves words that only look like a reminder in the title', (): void => {
    expect(parseQuickAdd('Remind Sam about the party', now).title).toBe('Remind Sam about the party');
    expect(parseQuickAdd('No milk left', now).title).toBe('No milk left');
  });
});

describe('quickAddReminderAt', (): void => {
  const due: TodoDue = { date: '2026-11-21', time: '17:00', timeZone: 'UTC' };

  it('works out the reminder from the phrase and the due time', (): void => {
    expect(quickAddReminderAt({ kind: QuickAddReminderKind.Before, minutes: 60 }, due, now)).toBe(
      '2026-11-21T16:00:00.000Z',
    );
    expect(quickAddReminderAt({ kind: QuickAddReminderKind.At, time: '16:00' }, due, now)).toBe(
      '2026-11-21T16:00:00.000Z',
    );
    expect(quickAddReminderAt({ kind: QuickAddReminderKind.In, minutes: 20 }, undefined, now)).toBe(
      new Date(now.getTime() + 20 * 60_000).toISOString(),
    );
    expect(quickAddReminderAt({ kind: QuickAddReminderKind.None }, due, now)).toBeNull();
    expect(quickAddReminderAt(undefined, due, now)).toBeUndefined();
  });

  it('reminds at the next such time when there is no due day', (): void => {
    const later: Date = new Date(
      quickAddReminderAt({ kind: QuickAddReminderKind.At, time: '16:00' }, undefined, now) ?? '',
    );
    expect([later.getDate(), later.getHours()]).toEqual([20, 16]);
    const earlier: Date = new Date(
      quickAddReminderAt({ kind: QuickAddReminderKind.At, time: '08:00' }, undefined, now) ?? '',
    );
    expect([earlier.getDate(), earlier.getHours()]).toEqual([21, 8]);
  });
});
