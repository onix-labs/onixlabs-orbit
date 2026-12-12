import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { ReminderState } from '@shared/calendar/models/reminder-state';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import { CalendarViewKind } from '@shared/calendar/models/calendar-view-kind';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewCalendar } from '../../../../core/platform/preview-calendar';
import { CheckedPreviewOrbitBridge } from '../../../../../../testing/checked-preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { flushAsync } from '../../../../../../testing/flush-async';
import { wallMinute } from '../../layout/wall-minute';
import { CalendarViewStore } from '../../services/calendar-view-store';
import { CalendarPage } from './calendar-page';

describe('CalendarPage', (): void => {
  let fixture: ComponentFixture<CalendarPage>;
  let store: CalendarViewStore;

  beforeEach(async (): Promise<void> => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: OrbitBridge, useValue: new CheckedPreviewOrbitBridge() },
        CalendarViewStore,
      ],
    });
    store = TestBed.inject(CalendarViewStore);
    fixture = TestBed.createComponent(CalendarPage);
    await fixture.whenStable();
    await store.start();
    await fixture.whenStable();
  });

  it('shows the week with the sample events, calendars and invitations', (): void => {
    expect(queryByTestId(fixture, 'time-grid')).toBeDefined();
    expect(queryByTestId(fixture, 'calendar-list')?.textContent).toContain('UK holidays');
    expect(queryByTestId(fixture, 'invitation-list')?.textContent).toContain('Quarterly review');
    expect(hostElement(fixture).textContent).toContain('Standup');
  });

  it('switches views from the keyboard', async (): Promise<void> => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'm' }));
    await fixture.whenStable();
    expect(store.view()).toBe(CalendarViewKind.Month);
    expect(queryByTestId(fixture, 'month-grid')).toBeDefined();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'a' }));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'agenda')).toBeDefined();
    const before: string = store.title();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    expect(store.title()).not.toBe(before);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 't' }));
    expect(store.focus()).toEqual(store.today());
  });

  it('moves a meeting by dragging it, keeping who is invited', async (): Promise<void> => {
    const surface: HTMLElement | undefined = queryByTestId(fixture, 'time-grid-surface');
    const block: Element | undefined = [...hostElement(fixture).querySelectorAll('[data-block]')].find(
      (element: Element): boolean => element.getAttribute('aria-label')?.startsWith('1:1 with Alex') === true,
    );
    if (surface === undefined || !(block instanceof HTMLElement)) {
      throw new Error('No meeting to drag.');
    }
    // A pixel a minute, and a hundred pixels a day, Monday first.
    surface.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 700, 1440);
    const at: (type: string, y: number) => PointerEvent = (type: string, y: number): PointerEvent =>
      new PointerEvent(type, { pointerId: 1, clientX: 150, clientY: y, bubbles: true, button: 0 });
    block.dispatchEvent(at('pointerdown', 14 * 60 + 5));
    surface.dispatchEvent(at('pointermove', 15 * 60 + 5));
    surface.dispatchEvent(at('pointerup', 15 * 60 + 5));
    await fixture.whenStable();
    await store.refresh();
    const moved: CalendarOccurrence | undefined = store
      .visibleOccurrences()
      .find((occurrence: CalendarOccurrence): boolean => occurrence.title === '1:1 with Alex');
    expect(store.error()).toBeUndefined();
    expect(moved === undefined ? undefined : wallMinute(Date.parse(moved.start), store.timeZone())).toBe(15 * 60);
    expect(moved?.hasAttendees).toBe(true);
  });

  it('renames and recolours a calendar', async (): Promise<void> => {
    const work: CalendarSummary | undefined = store
      .calendars()
      .find((calendar: CalendarSummary): boolean => calendar.name === 'Calendar');
    queryByTestId(fixture, `edit-calendar-${work?.id ?? ''}`)?.click();
    await fixture.whenStable();
    const name: HTMLInputElement | null = document.querySelector('[data-testid="calendar-name"] input');
    if (name === null) {
      throw new Error('No name field.');
    }
    name.value = 'Work';
    name.dispatchEvent(new Event('input'));
    document.querySelector<HTMLElement>('[data-testid="swatch-rose"]')?.click();
    document.querySelector<HTMLFormElement>('[data-testid="edit-calendar-dialog"]')?.requestSubmit();
    await flushAsync();
    await fixture.whenStable();

    expect(store.calendars().find((calendar: CalendarSummary): boolean => calendar.id === work?.id)).toMatchObject({
      name: 'Work',
      color: CalendarColor.Rose,
    });
  });

  it('lists a change that did not reach the account and settles it', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    const [event] = store.visibleOccurrences();
    if (!(bridge.calendar instanceof PreviewCalendar) || event === undefined) {
      throw new Error('No preview calendar.');
    }
    const preview: PreviewCalendar = bridge.calendar;
    preview.unsent = [
      {
        id: 7,
        kind: UnsentChangeKind.Failed,
        calendarId: event.calendarId,
        calendarName: 'Calendar',
        eventId: event.eventId,
        summary: `Changed “${event.title}”`,
        message: 'Microsoft answered 400.',
        createdAt: '2026-11-20T09:00:00.000Z',
      },
    ];
    await store.refresh();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'unsent-changes')?.textContent).toContain('is not saved to Calendar');
    queryByTestId(fixture, 'unsent-retry')?.click();
    await fixture.whenStable();
    await store.refresh();
    await fixture.whenStable();

    expect(preview.resolved).toEqual([{ id: 7, resolution: UnsentResolution.Retry }]);
    expect(queryByTestId(fixture, 'unsent-changes')).toBeUndefined();
  });

  it('lists reminders that are due or missed, and dismisses one', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    const [event] = store.visibleOccurrences();
    if (!(bridge.calendar instanceof PreviewCalendar) || event === undefined) {
      throw new Error('No preview calendar.');
    }
    bridge.calendar.reminders = [
      {
        key: 'r1',
        state: ReminderState.Missed,
        eventId: event.eventId,
        title: 'Standup',
        start: event.start,
        onlineMeetingUrl: 'https://teams.microsoft.com/l/meetup-join/abc',
      },
    ];
    await store.refresh();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'reminder-list')?.textContent).toContain('Missed');
    expect(queryByTestId(fixture, 'reminder-join')).toBeDefined();
    queryByTestId(fixture, 'reminder-dismiss')?.click();
    await flushAsync();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'reminder-list')).toBeUndefined();
  });

  it('shows the to-dos due on a day once switched on, and ticking one completes it', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    if (!(bridge.calendar instanceof PreviewCalendar)) {
      throw new Error('No preview calendar.');
    }
    const preview: PreviewCalendar = bridge.calendar;
    const day: string = formatCivilDate(store.focus());
    preview.todos = [
      { id: 'todo-1', title: 'Send invoice', due: { date: day } },
      { id: 'todo-2', title: 'Call the bank', due: { date: day, time: '15:00', timeZone: store.timeZone() } },
    ];
    await store.refresh();
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'todo-todo-1')).toBeUndefined();

    queryByTestId(fixture, 'toggle-todos')?.click();
    await flushAsync();
    await fixture.whenStable();

    expect(store.settings().showTodos).toBe(true);
    expect(queryByTestId(fixture, `all-day-${day}`)?.textContent).toContain('Send invoice');
    expect(queryByTestId(fixture, `column-${day}`)?.textContent).toContain('Call the bank');

    queryByTestId(fixture, 'todo-todo-1')?.querySelector<HTMLElement>('[data-testid="complete-todo"]')?.click();
    await flushAsync();
    await fixture.whenStable();

    expect(preview.completedTodos).toEqual(['todo-1']);
    expect(queryByTestId(fixture, 'todo-todo-1')).toBeUndefined();
    expect(queryByTestId(fixture, 'todo-todo-2')).toBeDefined();
  });

  it('leaves keys typed into fields alone', (): void => {
    const input: HTMLInputElement = document.createElement('input');
    document.body.append(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(store.view()).toBe(CalendarViewKind.Week);
    input.remove();
  });
});
