import { describe, expect, it } from 'vitest';

import { RepeatFrequency } from '@shared/todos/repeat-frequency';

import type { RemoteTodo } from '../sync/remote-todo';
import { graphTaskToRemote } from './graph-task-to-remote';

describe('graphTaskToRemote', (): void => {
  it('reads only "high" importance as high priority', (): void => {
    const read: ReadonlyArray<boolean | undefined> = ['high', 'normal', 'low', undefined].map(
      (importance: string | undefined): boolean | undefined =>
        graphTaskToRemote(importance === undefined ? { id: 't0' } : { id: 't0', importance }).isHighPriority,
    );

    expect(read).toEqual([true, false, false, false]);
  });

  it('reads a due day set east of UTC as that day, not the evening before', (): void => {
    // 15 April set in To Do in UTC+2 comes back from Graph as 14 April 22:00 UTC.
    const remote: RemoteTodo = graphTaskToRemote(
      { id: 't1', dueDateTime: { dateTime: '2027-04-14T22:00:00.0000000', timeZone: 'UTC' } },
      'Europe/Athens',
    );
    expect(remote.due).toEqual({ date: '2027-04-15' });
  });

  it('reads "the first Monday" and a last day', (): void => {
    const remote: RemoteTodo = graphTaskToRemote({
      id: 't4',
      recurrence: {
        pattern: { type: 'relativeMonthly', interval: 1, daysOfWeek: ['monday'], index: 'first' },
        range: { type: 'endDate', endDate: '2027-03-01' },
      },
    });
    expect(remote.repeat).toEqual({
      frequency: RepeatFrequency.Monthly,
      interval: 1,
      weekdays: [],
      weekOfMonth: 1,
      until: '2027-03-01',
    });
  });

  it('keeps a midnight due day, and one set west of UTC, as it is', (): void => {
    expect(
      graphTaskToRemote(
        { id: 't2', dueDateTime: { dateTime: '2026-12-01T00:00:00.0000000', timeZone: 'UTC' } },
        'Asia/Tokyo',
      ).due,
    ).toEqual({ date: '2026-12-01' });
    expect(
      graphTaskToRemote(
        { id: 't3', dueDateTime: { dateTime: '2026-12-01T05:00:00.0000000', timeZone: 'UTC' } },
        'America/New_York',
      ).due,
    ).toEqual({ date: '2026-12-01' });
  });
});
