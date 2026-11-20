import { describe, expect, it } from 'vitest';

import { groupByDay } from './group-by-day';
import type { HistoryDay } from './history-day';

describe('groupByDay', (): void => {
  it('names today and yesterday, newest first', (): void => {
    const now: Date = new Date(2026, 10, 20, 12);
    const days: ReadonlyArray<HistoryDay> = groupByDay(
      [
        { id: 3, url: 'https://c.example/', title: 'C', visitedAt: new Date(2026, 10, 20, 9).getTime() },
        { id: 2, url: 'https://b.example/', title: 'B', visitedAt: new Date(2026, 10, 19, 9).getTime() },
        { id: 1, url: 'https://a.example/', title: 'A', visitedAt: new Date(2026, 10, 17, 9).getTime() },
      ],
      now,
    );
    expect(days.map((day: HistoryDay): string => day.label).slice(0, 2)).toEqual(['Today', 'Yesterday']);
    expect(days[2]?.label).toContain('17 November 2026');
  });
});
