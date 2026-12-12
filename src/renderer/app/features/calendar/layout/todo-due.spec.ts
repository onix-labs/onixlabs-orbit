import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { CalendarTodoDue } from '@shared/calendar/models/calendar-todo-due';
import { describe, expect, it } from 'vitest';

import { todoDueAt } from './todo-due-at';
import { todoDueOn } from './todo-due-on';

const rent: CalendarTodo = { id: 'todo-1', title: 'Pay rent', due: { date: '2026-12-18' } };
const call: CalendarTodo = {
  id: 'todo-2',
  title: 'Call New York',
  due: { date: '2026-12-18', time: '20:00', timeZone: 'America/New_York' },
};

describe('todoDueOn', (): void => {
  it('moves a to-do due on a day to the day it was dropped on', (): void => {
    expect(todoDueOn(rent, { year: 2026, month: 12, day: 22 }, 'Europe/London')).toEqual({ date: '2026-12-22' });
  });

  it('moves a timed to-do by the days it was dragged across, keeping its time and zone', (): void => {
    // Shown in London on Saturday the 19th (01:00); dropped on Monday the 21st, two days on.
    expect(todoDueOn(call, { year: 2026, month: 12, day: 21 }, 'Europe/London')).toEqual({
      date: '2026-12-20',
      time: '20:00',
      timeZone: 'America/New_York',
    });
  });
});

describe('todoDueAt', (): void => {
  it('writes the dropped time on the to-do’s own clock', (): void => {
    expect(todoDueAt(call, Date.parse('2026-12-21T14:30:00Z'))).toEqual({
      date: '2026-12-21',
      time: '09:30',
      timeZone: 'America/New_York',
    });
  });

  it('gives a to-do due on a day a time where it was dropped', (): void => {
    const due: CalendarTodoDue = todoDueAt(rent, Date.parse('2026-12-21T14:30:00Z'));
    expect(due.timeZone).toBeUndefined();
    expect(due.time).toMatch(/^\d{2}:30$/);
  });
});
