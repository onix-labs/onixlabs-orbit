import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { flushAsync } from '../../../../../../testing/flush-async';
import { hostElement } from '../../../../../../testing/host-element';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import type { ProposedTime } from '../invitation-reply/proposed-time';
import { SchedulingView } from './scheduling-view';

function all(fixture: ComponentFixture<SchedulingView>, testId: string): ReadonlyArray<HTMLElement> {
  return [...hostElement(fixture).querySelectorAll<HTMLElement>(`[data-testid="${testId}"]`)];
}

function one(fixture: ComponentFixture<SchedulingView>, testId: string): HTMLElement {
  const found: HTMLElement | undefined = all(fixture, testId)[0];
  if (found === undefined) {
    throw new Error(`No ${testId}.`);
  }
  return found;
}

describe('SchedulingView', (): void => {
  let fixture: ComponentFixture<SchedulingView>;
  let bridge: PreviewOrbitBridge;
  let moves: Array<ProposedTime>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    bridge.calendar.schedules = {
      mine: [{ start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T10:00:00.000Z', showAs: ShowAs.Busy }],
      people: [
        {
          email: 'ada@contoso.com',
          status: ScheduleStatus.Known,
          busy: [{ start: '2026-11-24T11:00:00.000Z', end: '2026-11-24T12:00:00.000Z', showAs: ShowAs.Tentative }],
          workingHours: {
            days: [Weekday.Monday, Weekday.Tuesday],
            start: 9 * 60,
            end: 17 * 60,
            timeZone: 'America/New_York',
          },
        },
        { email: 'eve@elsewhere.example', status: ScheduleStatus.Unknown, busy: [] },
      ],
      suggestions: [{ start: '2026-11-24T16:00:00.000Z', end: '2026-11-24T17:00:00.000Z' }],
    };
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }] });
    const calendar: CalendarSummary | undefined = (await bridge.calendar.listCalendars())[1];
    fixture = TestBed.createComponent(SchedulingView);
    fixture.componentRef.setInput('calendarId', calendar?.id ?? '');
    fixture.componentRef.setInput('attendees', [
      { email: 'ada@contoso.com', name: 'Ada', isOptional: false },
      { email: 'eve@elsewhere.example', name: '', isOptional: true },
    ]);
    fixture.componentRef.setInput('start', Date.parse('2026-11-24T14:00:00Z'));
    fixture.componentRef.setInput('end', Date.parse('2026-11-24T15:00:00Z'));
    fixture.componentRef.setInput('timeZone', 'Europe/London');
    moves = [];
    fixture.componentInstance.timesChange.subscribe((times: ProposedTime): void => {
      moves.push(times);
    });
    await fixture.whenStable();
    one(fixture, 'schedule-toggle').click();
    await fixture.whenStable();
    await flushAsync();
    await fixture.whenStable();
  });

  it('shows a row for the user and each person, with their busy times', (): void => {
    const rows: ReadonlyArray<HTMLElement> = all(fixture, 'schedule-row');

    expect(
      rows.map((row: HTMLElement): string => row.querySelector('.schedule__name')?.textContent.trim() ?? ''),
    ).toEqual([
      expect.stringContaining('You'),
      expect.stringContaining('Ada'),
      expect.stringContaining('eve@elsewhere.example'),
    ]);
    expect(rows[0]?.querySelectorAll('[data-testid="schedule-busy"]')).toHaveLength(1);
    expect(rows[1]?.querySelector('[data-testid="schedule-busy"]')?.getAttribute('aria-label')).toContain('Tentative');
  });

  it('marks someone whose times can’t be seen as unknown, never free', (): void => {
    const rows: ReadonlyArray<HTMLElement> = all(fixture, 'schedule-row');

    expect(rows[2]?.querySelector('[data-testid="schedule-unknown"]')?.textContent).toContain('Unknown');
    expect(rows[2]?.querySelectorAll('[data-testid="schedule-busy"]')).toHaveLength(0);
    expect(hostElement(fixture).textContent).toContain('Unknown times aren’t counted as free');
  });

  it('shows someone’s working hours on the user’s clock', (): void => {
    expect(one(fixture, 'schedule-hours').textContent).toContain('(America/New_York)');
    const two: string = new Intl.DateTimeFormat(undefined, {
      hour: 'numeric',
      minute: '2-digit',
      timeZone: 'Europe/London',
    }).format(Date.parse('2026-11-24T14:00:00Z'));
    expect(one(fixture, 'schedule-hours').textContent).toContain(`Works ${two}`);
  });

  it('finds a time that suits everyone, and moves the meeting there', async (): Promise<void> => {
    one(fixture, 'schedule-find').click();
    await fixture.whenStable();

    one(fixture, 'schedule-suggestion').click();

    expect(moves).toEqual([{ start: '2026-11-24T16:00:00.000Z', end: '2026-11-24T17:00:00.000Z' }]);
  });

  it('moves the meeting a quarter of an hour with the arrow keys', (): void => {
    one(fixture, 'schedule-band').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));

    expect(moves).toEqual([{ start: '2026-11-24T14:15:00.000Z', end: '2026-11-24T15:15:00.000Z' }]);
  });
});
