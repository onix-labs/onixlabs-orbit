import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { todoDragType } from '../../layout/todo-drag-type';
import type { TodoMove } from '../../layout/todo-move';
import { TimeGrid } from './time-grid';
import type { TimeGridMove } from './time-grid-move';
import type { TimeGridSelection } from './time-grid-selection';

const monday: CivilDate = { year: 2026, month: 11, day: 16 };
const tuesday: CivilDate = { year: 2026, month: 11, day: 17 };

function meeting(): CalendarOccurrence {
  const eventId: string = 'event-1';
  const calendarId: string = 'calendar-1';
  if (!isCalendarEventId(eventId) || !isCalendarId(calendarId)) {
    throw new Error('Bad ids.');
  }
  return {
    eventId,
    calendarId,
    uid: 'a',
    title: 'Planning',
    location: 'Room 4',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-11-16T10:00:00.000Z',
    end: '2026-11-16T11:00:00.000Z',
    timeZone: 'UTC',
    isRecurring: false,
    isInvitation: false,
    myResponse: ResponseStatus.None,
    hasAttendees: false,
    color: CalendarColor.Violet,
    isReadOnly: false,
  };
}

const invoice: CalendarTodo = {
  id: 'todo-1',
  title: 'Send invoice',
  due: { date: '2026-11-16', time: '15:00', timeZone: 'UTC' },
};
const rent: CalendarTodo = { id: 'todo-2', title: 'Pay rent', due: { date: '2026-11-17' } };

// jsdom has no DragEvent: a mouse event carrying what a drag would.
function dropOf(id: string, x: number, y: number): MouseEvent {
  const event: MouseEvent = new MouseEvent('drop', { clientX: x, clientY: y, bubbles: true, cancelable: true });
  Object.defineProperty(event, 'dataTransfer', {
    value: { types: [todoDragType], getData: (type: string): string => (type === todoDragType ? id : '') },
  });
  return event;
}

function pointer(type: string, x: number, y: number): PointerEvent {
  return new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, button: 0 });
}

describe('TimeGrid', (): void => {
  let fixture: ComponentFixture<TimeGrid>;
  let surface: HTMLElement;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(TimeGrid);
    fixture.componentRef.setInput('days', [monday, tuesday]);
    fixture.componentRef.setInput('occurrences', [meeting()]);
    fixture.componentRef.setInput('timeZone', 'UTC');
    fixture.componentRef.setInput('today', monday);
    fixture.componentRef.setInput('now', Date.parse('2026-11-16T12:00:00Z'));
    await fixture.whenStable();
    const found: HTMLElement | undefined = queryByTestId(fixture, 'time-grid-surface');
    if (found === undefined) {
      throw new Error('No surface.');
    }
    surface = found;
    // jsdom lays nothing out: give the surface 1440px of height (a pixel a minute) and 200px of width.
    surface.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 200, 1440);
  });

  it('places events by time and draws the now line on today', (): void => {
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    expect(block?.style.top).toBe('41.6667%');
    expect(block?.getAttribute('aria-label')).toContain('Planning');
    expect(queryByTestId(fixture, 'now-line')?.style.top).toBe('50%');
  });

  it('opens an event that is clicked', (): void => {
    const seen: Array<CalendarOccurrence> = [];
    fixture.componentInstance.open.subscribe((occurrence: CalendarOccurrence): void => {
      seen.push(occurrence);
    });
    queryByTestId(fixture, 'event-event-1')?.click();
    expect(seen.map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual(['Planning']);
  });

  it('opens an event pressed and let go without moving, once, though the grid has the pointer', (): void => {
    const seen: Array<CalendarOccurrence> = [];
    fixture.componentInstance.open.subscribe((occurrence: CalendarOccurrence): void => {
      seen.push(occurrence);
    });
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 610));
    surface.dispatchEvent(pointer('pointerup', 50, 610));
    // Whether or not the click reaches the event itself, it opens only once.
    block?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(seen.map((occurrence: CalendarOccurrence): string => occurrence.title)).toEqual(['Planning']);
  });

  it('makes an event from a drag on empty time', async (): Promise<void> => {
    const seen: Array<TimeGridSelection> = [];
    fixture.componentInstance.create.subscribe((selection: TimeGridSelection): void => {
      seen.push(selection);
    });
    surface.dispatchEvent(pointer('pointerdown', 150, 840));
    surface.dispatchEvent(pointer('pointermove', 150, 930));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'drag-ghost')).toBeDefined();
    surface.dispatchEvent(pointer('pointerup', 150, 930));
    expect(seen).toEqual([{ start: '2026-11-17T14:00:00.000Z', end: '2026-11-17T15:30:00.000Z', isAllDay: false }]);
  });

  it('moves an event to another day and time', (): void => {
    const seen: Array<TimeGridMove> = [];
    fixture.componentInstance.move.subscribe((moved: TimeGridMove): void => {
      seen.push(moved);
    });
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 610));
    surface.dispatchEvent(pointer('pointermove', 150, 700));
    surface.dispatchEvent(pointer('pointerup', 150, 700));
    expect(seen.map((moved: TimeGridMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-17T11:30:00.000Z 2026-11-17T12:30:00.000Z',
    ]);
  });

  it('does not open an event that was dragged', (): void => {
    const opened: Array<CalendarOccurrence> = [];
    fixture.componentInstance.open.subscribe((occurrence: CalendarOccurrence): void => {
      opened.push(occurrence);
    });
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 610));
    surface.dispatchEvent(pointer('pointermove', 150, 700));
    surface.dispatchEvent(pointer('pointerup', 150, 700));
    block?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(opened).toEqual([]);
  });

  it('stretches an event from its bottom edge', (): void => {
    const seen: Array<TimeGridMove> = [];
    fixture.componentInstance.move.subscribe((moved: TimeGridMove): void => {
      seen.push(moved);
    });
    const handle: Element | null | undefined = queryByTestId(fixture, 'event-event-1')?.querySelector('[data-resize]');
    handle?.dispatchEvent(pointer('pointerdown', 50, 660));
    surface.dispatchEvent(pointer('pointermove', 50, 720));
    surface.dispatchEvent(pointer('pointerup', 50, 720));
    expect(seen.map((moved: TimeGridMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-16T10:00:00.000Z 2026-11-16T12:00:00.000Z',
    ]);
  });

  describe('with to-dos', (): void => {
    let moves: Array<TodoMove>;

    beforeEach(async (): Promise<void> => {
      fixture.componentRef.setInput('todos', [invoice, rent]);
      await fixture.whenStable();
      moves = [];
      fixture.componentInstance.moveTodo.subscribe((move: TodoMove): void => {
        moves.push(move);
      });
    });

    it('puts a to-do due on a day in the all-day row, and a timed one at its time', (): void => {
      expect(queryByTestId(fixture, 'all-day-2026-11-17')?.textContent).toContain('Pay rent');
      const timed: HTMLElement | undefined = queryByTestId(fixture, 'todo-todo-1');
      expect(queryByTestId(fixture, 'column-2026-11-16')?.contains(timed ?? null)).toBe(true);
      expect(timed?.style.top).toBe('62.5%');
    });

    it('never starts a new event from a press on a to-do', (): void => {
      const created: Array<TimeGridSelection> = [];
      fixture.componentInstance.create.subscribe((selection: TimeGridSelection): void => {
        created.push(selection);
      });
      queryByTestId(fixture, 'todo-todo-1')?.dispatchEvent(pointer('pointerdown', 50, 900));
      surface.dispatchEvent(pointer('pointerup', 50, 900));
      expect(created).toEqual([]);
    });

    it('makes a to-do dropped among the hours due at that time and day', (): void => {
      surface.dispatchEvent(dropOf('todo-1', 150, 9 * 60 + 35));
      expect(moves).toEqual([{ todo: invoice, due: { date: '2026-11-17', time: '09:30', timeZone: 'UTC' } }]);
    });

    it('makes a to-do dropped in the all-day row due on that day with no time', (): void => {
      queryByTestId(fixture, 'all-day-2026-11-16')?.dispatchEvent(dropOf('todo-1', 50, 0));
      expect(moves).toEqual([{ todo: invoice, due: { date: '2026-11-16' } }]);
    });

    it('moves nothing for a drop that carries no to-do of its own', (): void => {
      surface.dispatchEvent(dropOf('todo-elsewhere', 150, 600));
      expect(moves).toEqual([]);
    });
  });
});
