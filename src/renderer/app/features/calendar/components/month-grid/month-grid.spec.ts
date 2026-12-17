import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { sampleOccurrence } from '../../../../../../testing/sample-occurrence';
import type { OccurrenceMove } from '../../editing/occurrence-move';
import { todoDragType } from '../../layout/todo-drag-type';
import type { TodoMove } from '../../layout/todo-move';
import { viewDays } from '../../layout/view-days';
import { MonthGrid } from './month-grid';

describe('MonthGrid', (): void => {
  let fixture: ComponentFixture<MonthGrid>;
  const today: CivilDate = civilDateOf(Date.now(), systemTimeZone());

  beforeEach(async (): Promise<void> => {
    const days: ReadonlyArray<CivilDate> = viewDays(CalendarViewKind.Month, today, defaultCalendarSettings);
    const start: string = new Date(
      Date.UTC(days[0]?.year ?? 2026, (days[0]?.month ?? 1) - 1, days[0]?.day ?? 1) - 86_400_000,
    ).toISOString();
    const end: string = new Date(Date.now() + 60 * 86_400_000).toISOString();
    fixture = TestBed.createComponent(MonthGrid);
    fixture.componentRef.setInput('days', days);
    fixture.componentRef.setInput('focus', today);
    fixture.componentRef.setInput('today', today);
    fixture.componentRef.setInput('weekStart', Weekday.Monday);
    fixture.componentRef.setInput('occurrences', await new PreviewCalendar().listOccurrences({ start, end }));
    fixture.componentRef.setInput('timeZone', systemTimeZone());
    await fixture.whenStable();
  });

  it('draws six weeks with today marked', (): void => {
    const cell: HTMLElement | undefined = queryByTestId(fixture, `month-day-${formatCivilDate(today)}`);
    expect(cell?.classList.contains('month__day--today')).toBe(true);
    expect(queryByTestId(fixture, 'month-grid')?.querySelectorAll('.month__day')).toHaveLength(42);
  });

  it('numbers the weeks only when asked', async (): Promise<void> => {
    expect(queryByTestId(fixture, 'month-week-0')).toBeUndefined();

    fixture.componentRef.setInput(
      'days',
      viewDays(CalendarViewKind.Month, { year: 2026, month: 11, day: 20 }, defaultCalendarSettings),
    );
    fixture.componentRef.setInput('showWeekNumbers', true);
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'month-week-0')?.textContent.trim()).toBe('44');
    expect(queryByTestId(fixture, 'month-week-5')?.getAttribute('aria-label')).toBe('Week 49');
  });
});

describe('MonthGrid drags', (): void => {
  let fixture: ComponentFixture<MonthGrid>;
  const first: CivilDate = { year: 2026, month: 11, day: 30 };
  const tripId: string = 'event-2';
  if (!isCalendarEventId(tripId)) {
    throw new Error('Bad id.');
  }
  const trip: CalendarOccurrence = sampleOccurrence({
    eventId: tripId,
    title: 'Trip',
    isAllDay: true,
    start: '2026-12-08',
    end: '2026-12-11',
  });
  const lunch: CalendarOccurrence = sampleOccurrence({
    start: '2026-12-09T12:00:00.000Z',
    end: '2026-12-09T13:00:00.000Z',
  });

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(MonthGrid);
    fixture.componentRef.setInput(
      'days',
      Array.from({ length: 42 }, (_value: unknown, index: number): CivilDate => addDays(first, index)),
    );
    fixture.componentRef.setInput('focus', { year: 2026, month: 12, day: 1 });
    fixture.componentRef.setInput('today', { year: 2026, month: 12, day: 1 });
    fixture.componentRef.setInput('weekStart', Weekday.Monday);
    fixture.componentRef.setInput('occurrences', [trip, lunch]);
    fixture.componentRef.setInput('timeZone', 'UTC');
    await fixture.whenStable();
  });

  function moves(): Array<OccurrenceMove> {
    const seen: Array<OccurrenceMove> = [];
    fixture.componentInstance.move.subscribe((moved: OccurrenceMove): void => {
      seen.push(moved);
    });
    const weeks: Element | null = hostElement(fixture).querySelector('.month__weeks');
    if (!(weeks instanceof HTMLElement)) {
      throw new Error('No weeks.');
    }
    // A hundred pixels a day, a hundred a week.
    weeks.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 700, 600);
    return seen;
  }

  function press(type: string, x: number, y: number): PointerEvent {
    return new PointerEvent(type, { pointerId: 1, clientX: x, clientY: y, bubbles: true, button: 0 });
  }

  it('draws an event in its Outlook category’s colour, and others in their calendar’s', async (): Promise<void> => {
    const chip: HTMLElement | null = hostElement(fixture).querySelector<HTMLElement>('.month-chip');
    expect(chip?.style.getPropertyValue('--calendar-color')).toBe('');

    fixture.componentRef.setInput('occurrences', [trip, { ...lunch, categoryColor: '#3e7bd6' }]);
    await fixture.whenStable();

    const tinted: HTMLElement | null = hostElement(fixture).querySelector<HTMLElement>('.month-chip');
    expect(tinted?.style.getPropertyValue('--calendar-color')).toBe('#3e7bd6');
    expect(tinted?.classList.contains('month-chip--blue')).toBe(true);
  });

  it('draws an all-day event over several days as one bar', (): void => {
    const bars: NodeListOf<HTMLElement> = hostElement(fixture).querySelectorAll<HTMLElement>(
      '[data-testid="month-bar-event-2"]',
    );

    expect(bars).toHaveLength(1);
    expect(bars[0]?.style.gridColumn).toBe('2 / span 3');
  });

  it('moves an event to another day, keeping its time', (): void => {
    const seen: Array<OccurrenceMove> = moves();
    const chip: Element | null = hostElement(fixture).querySelector('.month-chip');
    // Wednesday 9 December is the third day of the second week; Friday the fifth.
    chip?.dispatchEvent(press('pointerdown', 250, 150));
    chip?.dispatchEvent(press('pointermove', 450, 150));
    chip?.dispatchEvent(press('pointerup', 450, 150));

    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-12-11T12:00:00.000Z 2026-12-11T13:00:00.000Z',
    ]);
  });

  it('stretches an all-day event by its last day', (): void => {
    const seen: Array<OccurrenceMove> = moves();
    const handle: Element | null = hostElement(fixture).querySelector(
      '[data-testid="month-bar-event-2"] [data-stretch="end"]',
    );
    handle?.dispatchEvent(press('pointerdown', 350, 150));
    handle?.dispatchEvent(press('pointermove', 650, 250));
    handle?.dispatchEvent(press('pointerup', 650, 250));

    expect(seen.map((moved: OccurrenceMove): string => `${moved.start} ${moved.end}`)).toEqual([
      '2026-12-08 2026-12-21',
    ]);
  });

  it('shows a to-do below the bars on its day, and a press on it never drags an event', async (): Promise<void> => {
    const rent: CalendarTodo = { id: 'todo-1', title: 'Pay rent', due: { date: '2026-12-09', time: '09:00' } };
    fixture.componentRef.setInput('todos', [rent]);
    fixture.componentRef.setInput('showWeekNumbers', true);
    await fixture.whenStable();
    const seen: Array<OccurrenceMove> = moves();
    const day: HTMLElement | undefined = queryByTestId(fixture, 'month-day-2026-12-09');
    const chip: HTMLElement | undefined = queryByTestId(fixture, 'todo-todo-1');

    expect(day?.querySelector('.month__items')?.contains(chip ?? null)).toBe(true);
    expect(day?.textContent).toContain('Lunch');
    chip?.dispatchEvent(press('pointerdown', 250, 150));
    chip?.dispatchEvent(press('pointermove', 450, 150));
    chip?.dispatchEvent(press('pointerup', 450, 150));
    expect(seen).toEqual([]);
  });

  it('makes a to-do dropped on another day due then, at its time, with week numbers shown', async (): Promise<void> => {
    const rent: CalendarTodo = { id: 'todo-1', title: 'Pay rent', due: { date: '2026-12-09', time: '09:00' } };
    fixture.componentRef.setInput('todos', [rent]);
    fixture.componentRef.setInput('showWeekNumbers', true);
    await fixture.whenStable();
    const todoMoves: Array<TodoMove> = [];
    fixture.componentInstance.moveTodo.subscribe((move: TodoMove): void => {
      todoMoves.push(move);
    });
    // jsdom has no DragEvent: a mouse event carrying what a drag would.
    const drop: MouseEvent = new MouseEvent('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(drop, 'dataTransfer', {
      value: { types: [todoDragType], getData: (type: string): string => (type === todoDragType ? 'todo-1' : '') },
    });

    queryByTestId(fixture, 'month-day-2026-12-11')?.dispatchEvent(drop);

    expect(todoMoves).toEqual([{ todo: rent, due: { date: '2026-12-11', time: '09:00' } }]);
  });
});
