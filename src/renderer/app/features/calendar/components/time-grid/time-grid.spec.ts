import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { TimeGridDensity } from '@shared/calendar/models/time-grid-density';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { todoDragType } from '../../layout/todo-drag-type';
import type { TodoMove } from '../../layout/todo-move';
import { TimeGrid } from './time-grid';
import type { OccurrenceMove } from '../../editing/occurrence-move';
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

function pointer(type: string, x: number, y: number, altKey: boolean = false): PointerEvent {
  return new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, button: 0, altKey });
}

function moves(fixture: ComponentFixture<TimeGrid>): Array<OccurrenceMove> {
  const seen: Array<OccurrenceMove> = [];
  fixture.componentInstance.move.subscribe((moved: OccurrenceMove): void => {
    seen.push(moved);
  });
  return seen;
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

  it("shows only the user's hours until a second zone is chosen", async (): Promise<void> => {
    expect(queryByTestId(fixture, 'second-zone-hours')).toBeUndefined();

    fixture.componentRef.setInput('secondTimeZone', 'Asia/Kolkata');
    await fixture.whenStable();

    const hours: HTMLElement | undefined = queryByTestId(fixture, 'second-zone-hours');
    expect(hours?.querySelectorAll('.grid__hour')).toHaveLength(24);
    expect(hours?.textContent).toContain(':30');
    expect(queryByTestId(fixture, 'second-zone-name')?.textContent.trim()).not.toBe('');
    expect(queryByTestId(fixture, 'zone-name')?.textContent.trim()).not.toBe('');
  });

  it('makes hours shorter or taller as the user chooses', async (): Promise<void> => {
    const grid: HTMLElement | undefined = queryByTestId(fixture, 'time-grid');
    expect(grid?.style.getPropertyValue('--grid-hour-height')).toBe('3rem');

    fixture.componentRef.setInput('density', TimeGridDensity.Compact);
    await fixture.whenStable();

    expect(grid?.style.getPropertyValue('--grid-hour-height')).toBe('2rem');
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
    const seen: Array<OccurrenceMove> = [];
    fixture.componentInstance.move.subscribe((moved: OccurrenceMove): void => {
      seen.push(moved);
    });
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 610));
    surface.dispatchEvent(pointer('pointermove', 150, 700));
    surface.dispatchEvent(pointer('pointerup', 150, 700));
    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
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
    const seen: Array<OccurrenceMove> = [];
    fixture.componentInstance.move.subscribe((moved: OccurrenceMove): void => {
      seen.push(moved);
    });
    const handle: Element | null | undefined = queryByTestId(fixture, 'event-event-1')?.querySelector(
      '[data-resize="end"]',
    );
    handle?.dispatchEvent(pointer('pointerdown', 50, 660));
    surface.dispatchEvent(pointer('pointermove', 50, 720));
    surface.dispatchEvent(pointer('pointerup', 50, 720));
    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-16T10:00:00.000Z 2026-11-16T12:00:00.000Z',
    ]);
  });

  it('stretches an event from its top edge', (): void => {
    const seen: Array<OccurrenceMove> = moves(fixture);
    const handle: Element | null | undefined = queryByTestId(fixture, 'event-event-1')?.querySelector(
      '[data-resize="start"]',
    );
    handle?.dispatchEvent(pointer('pointerdown', 50, 600));
    surface.dispatchEvent(pointer('pointermove', 50, 540));
    surface.dispatchEvent(pointer('pointerup', 50, 540));

    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-16T09:00:00.000Z 2026-11-16T11:00:00.000Z',
    ]);
  });

  it('moves an event past midnight, drawing where it would go in both days', async (): Promise<void> => {
    const seen: Array<OccurrenceMove> = moves(fixture);
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 615));
    surface.dispatchEvent(pointer('pointermove', 50, 1410));
    await fixture.whenStable();

    expect(hostElement(fixture).querySelectorAll<HTMLElement>('[data-testid="drag-ghost"]')).toHaveLength(2);
    surface.dispatchEvent(pointer('pointerup', 50, 1410));
    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-16T23:15:00.000Z 2026-11-17T00:15:00.000Z',
    ]);
  });

  it('drags a copy while ⌥ is held', (): void => {
    const seen: Array<OccurrenceMove> = moves(fixture);
    const block: HTMLElement | undefined = queryByTestId(fixture, 'event-event-1');
    block?.dispatchEvent(pointer('pointerdown', 50, 610, true));
    surface.dispatchEvent(pointer('pointermove', 50, 730, true));
    surface.dispatchEvent(pointer('pointerup', 50, 730, true));

    expect(seen.map((moved: OccurrenceMove): boolean => moved.isCopy)).toEqual([true]);
  });

  it('draws an all-day event over several days as one bar, and drags it along the row', async (): Promise<void> => {
    fixture.componentRef.setInput('occurrences', [
      { ...meeting(), isAllDay: true, start: '2026-11-16', end: '2026-11-18', title: 'Conference' },
    ]);
    await fixture.whenStable();
    const row: HTMLElement | undefined = queryByTestId(fixture, 'all-day-row');
    const bars: NodeListOf<HTMLElement> = hostElement(fixture).querySelectorAll<HTMLElement>(
      '[data-testid="all-day-event-event-1"]',
    );
    expect(bars).toHaveLength(1);
    expect(bars[0]?.style.gridColumn).toBe('1 / span 2');
    if (row === undefined) {
      throw new Error('No all-day row.');
    }
    row.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 200, 24);
    const seen: Array<OccurrenceMove> = moves(fixture);
    const handle: Element | null | undefined = bars[0]?.querySelector('[data-stretch="start"]');
    handle?.dispatchEvent(pointer('pointerdown', 10, 10));
    row.dispatchEvent(pointer('pointermove', 150, 10));
    row.dispatchEvent(pointer('pointerup', 150, 10));

    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-11-17 2026-11-18',
    ]);
  });

  describe('with to-dos', (): void => {
    let todoMoves: Array<TodoMove>;

    beforeEach(async (): Promise<void> => {
      fixture.componentRef.setInput('todos', [invoice, rent]);
      await fixture.whenStable();
      todoMoves = [];
      fixture.componentInstance.moveTodo.subscribe((move: TodoMove): void => {
        todoMoves.push(move);
      });
    });

    it('puts a to-do due on a day in the all-day row, and a timed one at its time', (): void => {
      const daily: HTMLElement | undefined = queryByTestId(fixture, 'todo-todo-2');
      expect(queryByTestId(fixture, 'all-day-row')?.contains(daily ?? null)).toBe(true);
      expect(daily?.style.gridColumn).toBe('2');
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
      expect(todoMoves).toEqual([{ todo: invoice, due: { date: '2026-11-17', time: '09:30', timeZone: 'UTC' } }]);
    });

    it('makes a to-do dropped in the all-day row due on that day with no time', (): void => {
      const allDayRow: HTMLElement | undefined = queryByTestId(fixture, 'all-day-row');
      if (allDayRow === undefined) {
        throw new Error('No all-day row.');
      }
      allDayRow.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 200, 24);
      allDayRow.dispatchEvent(dropOf('todo-1', 50, 10));
      expect(todoMoves).toEqual([{ todo: invoice, due: { date: '2026-11-16' } }]);
    });

    it('moves nothing for a drop that carries no to-do of its own', (): void => {
      surface.dispatchEvent(dropOf('todo-elsewhere', 150, 600));
      expect(todoMoves).toEqual([]);
    });
  });
});
