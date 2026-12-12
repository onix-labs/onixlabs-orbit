import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { describe, expect, it } from 'vitest';

import type { PlacedTodo } from './placed-todo';
import { todosOnDay } from './todos-on-day';

const friday: CivilDate = { year: 2026, month: 12, day: 18 };
const saturday: CivilDate = { year: 2026, month: 12, day: 19 };

const invoice: CalendarTodo = {
  id: 'todo-1',
  title: 'Send invoice',
  due: { date: '2026-12-18', time: '15:00', timeZone: 'Europe/London' },
};
const rent: CalendarTodo = { id: 'todo-2', title: 'Pay rent', due: { date: '2026-12-18' } };
const late: CalendarTodo = {
  id: 'todo-3',
  title: 'Call New York',
  due: { date: '2026-12-18', time: '20:00', timeZone: 'America/New_York' },
};

describe('todosOnDay', (): void => {
  it('puts a to-do due on Friday on Friday, the whole-day ones first, then by time', (): void => {
    const placed: ReadonlyArray<PlacedTodo> = todosOnDay([invoice, rent], friday, 'Europe/London');

    expect(placed.map((item: PlacedTodo): string => item.todo.id)).toEqual(['todo-2', 'todo-1']);
    expect(placed[0]?.minute).toBeUndefined();
    expect(placed[1]?.minute).toBe(15 * 60);
  });

  it('moves a timed to-do to where its instant falls in the calendar’s zone', (): void => {
    // 20:00 in New York is 01:00 the next day in London.
    expect(todosOnDay([late], friday, 'Europe/London')).toEqual([]);
    expect(todosOnDay([late], saturday, 'Europe/London')).toMatchObject([{ minute: 60 }]);
  });

  it('keeps a to-do due on a day on that day whatever the zone', (): void => {
    expect(todosOnDay([rent], friday, 'Pacific/Auckland')).toHaveLength(1);
  });
});
