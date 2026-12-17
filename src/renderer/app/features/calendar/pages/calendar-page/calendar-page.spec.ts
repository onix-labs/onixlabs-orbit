import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AttachmentKind } from '@shared/ai/attachment-kind';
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
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { AssistantPanelRequests } from '../../../../shared/parts/assistant-panel-requests';
import { CheckedPreviewOrbitBridge } from '../../../../../../testing/checked-preview-orbit-bridge';
import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { flushAsync } from '../../../../../../testing/flush-async';
import { wallMinute } from '../../layout/wall-minute';
import { CalendarSearch } from '../../services/calendar-search';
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
        CalendarSearch,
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
    expect(queryByTestId(fixture, 'all-day-row')?.textContent).toContain('Send invoice');
    expect(queryByTestId(fixture, `column-${day}`)?.textContent).toContain('Call the bank');

    queryByTestId(fixture, 'todo-todo-1')?.querySelector<HTMLElement>('[data-testid="complete-todo"]')?.click();
    await flushAsync();
    await fixture.whenStable();

    expect(preview.completedTodos).toEqual(['todo-1']);
    expect(queryByTestId(fixture, 'todo-todo-1')).toBeUndefined();
    expect(queryByTestId(fixture, 'todo-todo-2')).toBeDefined();
  });

  function eventButton(title: string): HTMLElement {
    const found: Element | undefined = [...hostElement(fixture).querySelectorAll('[data-occurrence]')].find(
      (element: Element): boolean => element.textContent.includes(title),
    );
    if (!(found instanceof HTMLElement)) {
      throw new Error(`No ${title} on screen.`);
    }
    return found;
  }

  function titles(): ReadonlyArray<string> {
    return store.visibleOccurrences().map((occurrence: CalendarOccurrence): string => occurrence.title);
  }

  async function settle(): Promise<void> {
    await flushAsync();
    await fixture.whenStable();
    await store.refresh();
    await fixture.whenStable();
  }

  it('asks about the event the keyboard is on, attaching it', async (): Promise<void> => {
    const requests: AssistantPanelRequests = TestBed.inject(AssistantPanelRequests);
    queryByTestId(fixture, 'ask-calendar')?.click();
    expect(requests.take()?.item).toBeUndefined();

    eventButton('Lunch with Priya').focus();
    await fixture.whenStable();
    queryByTestId(fixture, 'ask-calendar')?.click();

    expect(requests.take()?.item).toMatchObject({ kind: AttachmentKind.Event, title: 'Lunch with Priya' });
  });

  it('deletes the event the keyboard is on with Delete', async (): Promise<void> => {
    const lunch: HTMLElement = eventButton('Lunch with Priya');
    lunch.focus();
    lunch.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    await settle();

    expect(titles()).not.toContain('Lunch with Priya');
  });

  it('brings a deleted event back with ⌘Z, and deletes it again with ⇧⌘Z', async (): Promise<void> => {
    const lunch: HTMLElement = eventButton('Lunch with Priya');
    lunch.focus();
    lunch.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
    await settle();
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', metaKey: true, bubbles: true }));
    await settle();

    const back: CalendarOccurrence | undefined = store
      .visibleOccurrences()
      .find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Lunch with Priya');
    expect(back?.location).toBe('Dishoom, King’s Cross');

    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', metaKey: true, shiftKey: true, bubbles: true }),
    );
    await settle();
    expect(titles()).not.toContain('Lunch with Priya');
  });

  it('puts a dragged meeting back where it was with ⌘Z', async (): Promise<void> => {
    const surface: HTMLElement | undefined = queryByTestId(fixture, 'time-grid-surface');
    const block: HTMLElement = eventButton('1:1 with Alex');
    if (surface === undefined) {
      throw new Error('No grid.');
    }
    surface.getBoundingClientRect = (): DOMRect => new DOMRect(0, 0, 700, 1440);
    const at: (type: string, y: number) => PointerEvent = (type: string, y: number): PointerEvent =>
      new PointerEvent(type, { pointerId: 1, clientX: 150, clientY: y, bubbles: true, button: 0 });
    block.dispatchEvent(at('pointerdown', 14 * 60 + 5));
    surface.dispatchEvent(at('pointermove', 16 * 60 + 5));
    surface.dispatchEvent(at('pointerup', 16 * 60 + 5));
    await settle();
    const startOf: () => number | undefined = (): number | undefined => {
      const meeting: CalendarOccurrence | undefined = store
        .visibleOccurrences()
        .find((occurrence: CalendarOccurrence): boolean => occurrence.title === '1:1 with Alex');
      return meeting === undefined ? undefined : wallMinute(Date.parse(meeting.start), store.timeZone());
    };
    expect(startOf()).toBe(16 * 60);

    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, bubbles: true }));
    await settle();

    expect(startOf()).toBe(14 * 60);
  });

  it('moves the keyboard between events with the arrows, leaving the view where it is', async (): Promise<void> => {
    const before: string = store.title();
    const lunch: HTMLElement = eventButton('Lunch with Priya');
    lunch.focus();
    lunch.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();

    expect(document.activeElement).not.toBe(lunch);
    expect(document.activeElement?.hasAttribute('data-occurrence')).toBe(true);
    expect(store.title()).toBe(before);
  });

  it('duplicates an event from its right-click menu, without inviting anyone', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    if (!(bridge instanceof PreviewOrbitBridge)) {
      throw new Error('No preview bridge.');
    }
    bridge.menuChoice = 'duplicate';
    eventButton('1:1 with Alex').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await settle();

    const copies: ReadonlyArray<CalendarOccurrence> = store
      .visibleOccurrences()
      .filter((occurrence: CalendarOccurrence): boolean => occurrence.title === '1:1 with Alex');
    expect(copies).toHaveLength(2);
    expect(copies.map((occurrence: CalendarOccurrence): boolean => occurrence.hasAttendees).sort()).toEqual([
      false,
      true,
    ]);
  });

  it('copies an event’s details from its right-click menu', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    if (!(bridge instanceof PreviewOrbitBridge)) {
      throw new Error('No preview bridge.');
    }
    bridge.menuChoice = 'copy';
    eventButton('Lunch with Priya').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await settle();

    expect(bridge.copiedTexts.at(-1)).toContain('Lunch with Priya\n');
    expect(bridge.copiedTexts.at(-1)).toContain('Dishoom');
  });

  it('moves an event to another calendar from its right-click menu', async (): Promise<void> => {
    const bridge: OrbitBridge = TestBed.inject(OrbitBridge);
    const family: CalendarSummary | undefined = store
      .calendars()
      .find((calendar: CalendarSummary): boolean => calendar.name === 'Family');
    if (!(bridge instanceof PreviewOrbitBridge) || family === undefined) {
      throw new Error('No preview bridge.');
    }
    bridge.menuChoice = `calendar:${family.id}`;
    eventButton('Lunch with Priya').dispatchEvent(new MouseEvent('contextmenu', { bubbles: true }));
    await settle();

    expect(
      store
        .visibleOccurrences()
        .find((occurrence: CalendarOccurrence): boolean => occurrence.title === 'Lunch with Priya')?.calendarId,
    ).toBe(family.id);
  });

  it('searches from the header, reached with /, and opens a result on its day', async (): Promise<void> => {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: '/' }));
    const field: HTMLInputElement | null = document.querySelector('[data-testid="calendar-search"] input');
    if (field === null) {
      throw new Error('No search field.');
    }
    expect(document.activeElement).toBe(field);

    field.value = 'smile';
    field.dispatchEvent(new Event('input'));
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 200);
    });
    await flushAsync();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'calendar-search-results')?.textContent).toContain('Dentist');
    queryByTestId(fixture, 'calendar-search-result')?.click();
    await flushAsync();
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'calendar-search-results')).toBeUndefined();
    expect(store.view()).toBe(CalendarViewKind.Day);
    expect(document.querySelector<HTMLInputElement>('[data-testid="event-title"] input')?.value).toBe('Dentist');
  });

  it('empties the search with Escape', async (): Promise<void> => {
    const field: HTMLInputElement | null = document.querySelector('[data-testid="calendar-search"] input');
    if (field === null) {
      throw new Error('No search field.');
    }
    field.value = 'dentist';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'calendar-search-results')).toBeDefined();

    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();

    expect(queryByTestId(fixture, 'calendar-search-results')).toBeUndefined();
    expect(field.value).toBe('');
  });

  it('leaves the arrows typed into quick add and search to the field', async (): Promise<void> => {
    const before: string = store.title();
    for (const testId of ['calendar-quick-add', 'calendar-search']) {
      const field: HTMLInputElement | null = document.querySelector(`[data-testid="${testId}"] input`);
      if (field === null) {
        throw new Error(`No ${testId} field.`);
      }
      field.focus();
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true }));
      await fixture.whenStable();

      expect(document.activeElement).toBe(field);
    }
    expect(store.title()).toBe(before);
    expect(titles()).toContain('Lunch with Priya');
  });

  it('leaves keys typed into fields alone', (): void => {
    const input: HTMLInputElement = document.createElement('input');
    document.body.append(input);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'm', bubbles: true }));
    expect(store.view()).toBe(CalendarViewKind.Week);
    input.remove();
  });
});
