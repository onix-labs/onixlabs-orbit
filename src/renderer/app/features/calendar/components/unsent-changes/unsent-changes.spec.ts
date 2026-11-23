import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { UnsentChanges } from './unsent-changes';

function eventId(value: string): CalendarEventId {
  if (!isCalendarEventId(value)) {
    throw new Error(value);
  }
  return value;
}

function calendarId(value: string): CalendarId {
  if (!isCalendarId(value)) {
    throw new Error(value);
  }
  return value;
}

const clash: UnsentChange = {
  id: 1,
  kind: UnsentChangeKind.Conflict,
  calendarId: calendarId('calendar-work'),
  calendarName: 'Calendar',
  eventId: eventId('event-1'),
  summary: 'Changed “Planning”',
  message: 'It was changed elsewhere at the same time.',
  mine: {
    title: 'Planning',
    start: '2026-11-24T10:00:00.000Z',
    end: '2026-11-24T11:00:00.000Z',
    isAllDay: false,
    location: '',
  },
  theirs: {
    title: 'Planning (moved)',
    start: '2026-11-24T14:00:00.000Z',
    end: '2026-11-24T15:00:00.000Z',
    isAllDay: false,
    location: 'Room 4',
  },
  createdAt: '2026-11-20T09:00:00.000Z',
};
const refused: UnsentChange = {
  ...clash,
  id: 2,
  kind: UnsentChangeKind.Failed,
  message: 'Microsoft answered 400.',
  theirs: undefined,
};

describe('UnsentChanges', (): void => {
  let fixture: ComponentFixture<UnsentChanges>;
  let chosen: Array<ResolveUnsentRequest>;

  beforeEach(async (): Promise<void> => {
    fixture = TestBed.createComponent(UnsentChanges);
    fixture.componentRef.setInput('changes', [clash, refused]);
    fixture.componentRef.setInput('timeZone', 'Europe/London');
    chosen = [];
    fixture.componentInstance.resolve.subscribe((request: ResolveUnsentRequest): void => {
      chosen.push(request);
    });
    await fixture.whenStable();
  });

  it('shows both versions after a clash and keeps the one chosen', (): void => {
    const text: string = queryByTestId(fixture, 'unsent-1')?.textContent ?? '';
    expect(text).toContain('clashed with a change made elsewhere');
    expect(text).toContain('Yours');
    expect(text).toMatch(/Planning · \S.*24/);
    expect(text).toMatch(/Planning \(moved\) · \S.*24.* · Room 4/);

    queryByTestId(fixture, 'unsent-1')?.querySelector<HTMLElement>('[data-testid="unsent-keep-mine"]')?.click();

    expect(chosen).toEqual([{ id: 1, resolution: UnsentResolution.KeepMine }]);
  });

  it('offers Try Again and Discard for a change the account refused', (): void => {
    const notice: HTMLElement | undefined = queryByTestId(fixture, 'unsent-2');
    expect(notice?.textContent).toContain('is not saved to Calendar');
    expect(notice?.textContent).toContain('Microsoft answered 400.');

    notice?.querySelector<HTMLElement>('[data-testid="unsent-retry"]')?.click();
    notice?.querySelector<HTMLElement>('[data-testid="unsent-discard"]')?.click();

    expect(chosen).toEqual([
      { id: 2, resolution: UnsentResolution.Retry },
      { id: 2, resolution: UnsentResolution.Discard },
    ]);
  });

  it('shows the account’s text as text, never as markup', async (): Promise<void> => {
    fixture.componentRef.setInput('changes', [
      { ...clash, theirs: { ...clash.theirs, title: '<img src=x onerror=alert(1)>' } },
    ]);
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('img')).toBeNull();
    expect(hostElement(fixture).textContent).toContain('<img src=x onerror=alert(1)>');
  });
});
