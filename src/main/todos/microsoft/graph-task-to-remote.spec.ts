import { describe, expect, it } from 'vitest';

import type { RemoteTodo } from '../sync/remote-todo';
import { graphTaskToRemote } from './graph-task-to-remote';

describe('graphTaskToRemote', (): void => {
  it('reads a due day set east of UTC as that day, not the evening before', (): void => {
    // 15 April set in To Do in UTC+2 comes back from Graph as 14 April 22:00 UTC.
    const remote: RemoteTodo = graphTaskToRemote(
      { id: 't1', dueDateTime: { dateTime: '2027-04-14T22:00:00.0000000', timeZone: 'UTC' } },
      'Europe/Athens',
    );
    expect(remote.due).toEqual({ date: '2027-04-15' });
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
