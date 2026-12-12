import { AccountProvider } from '@shared/accounts/account-provider';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import type { SchedulesResult } from '@shared/calendar/requests/schedules-result';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CalendarProvider } from '../providers/calendar-provider';
import { GraphCalendarProvider } from '../providers/graph/graph-calendar-provider';
import type { CalendarRecord } from '../storage/calendar-record';
import type { CalendarSync } from '../sync/calendar-sync';
import { CalendarTestBed } from '../testing/calendar-test-bed';
import { createTestSync } from '../testing/create-test-sync';
import { draftOf } from '../testing/draft-of';
import { FakeGraphServer } from '../testing/fake-graph-server';
import { testAccounts } from '../testing/test-accounts';
import { MeetingScheduler } from './meeting-scheduler';

function workday(timeZone: string): Readonly<Record<string, unknown>> {
  return {
    daysOfWeek: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday'],
    startTime: '09:00:00.0000000',
    endTime: '17:00:00.0000000',
    timeZone: { name: timeZone },
  };
}

function busy(start: string, end: string, status: string = 'busy'): Readonly<Record<string, unknown>> {
  return { status, start: { dateTime: start, timeZone: 'UTC' }, end: { dateTime: end, timeZone: 'UTC' } };
}

describe('MeetingScheduler with Outlook', (): void => {
  let bed: CalendarTestBed;
  let server: FakeGraphServer;
  let sync: CalendarSync;
  let scheduler: MeetingScheduler;
  let outlook: CalendarSummary;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(testAccounts.slice(0, 1)).start();
    await bed.settings.save({
      ...bed.settings.settings,
      timeZone: 'Europe/London',
      workingDays: [Weekday.Monday, Weekday.Tuesday, Weekday.Wednesday, Weekday.Thursday, Weekday.Friday],
      workingHoursStart: 9 * 60,
      workingHoursEnd: 17 * 60,
    });
    server = new FakeGraphServer();
    const providers: Map<AccountProvider, CalendarProvider> = new Map<AccountProvider, CalendarProvider>([
      [AccountProvider.Microsoft, new GraphCalendarProvider(server, bed.directory, (): string => 'UTC')],
    ]);
    sync = createTestSync(bed, providers);
    await sync.syncNow();
    const found: CalendarSummary | undefined = (await bed.service.listCalendars()).find(
      (calendar: CalendarSummary): boolean => calendar.accountId !== undefined,
    );
    if (found === undefined) {
      throw new Error('No Outlook calendar.');
    }
    outlook = found;
    scheduler = new MeetingScheduler(bed.service, bed.accounts, providers, bed.clock);
    // Tuesday 24 November 2026; the clock reads Friday 20th.
    server.schedules.set('ada@contoso.com', {
      scheduleId: 'ada@contoso.com',
      scheduleItems: [busy('2026-11-24T09:00:00.0000000', '2026-11-24T10:30:00.0000000')],
      workingHours: workday('GMT Standard Time'),
    });
    server.schedules.set('grace@contoso.com', {
      scheduleId: 'grace@contoso.com',
      scheduleItems: [
        busy('2026-11-24T11:00:00.0000000', '2026-11-24T12:00:00.0000000', 'tentative'),
        busy('2026-11-24T08:00:00.0000000', '2026-11-24T09:00:00.0000000', 'free'),
      ],
      // Grace works in New York: 09:00 there is 14:00 in London.
      workingHours: workday('Eastern Standard Time'),
    });
    server.schedules.set('linus@contoso.com', {
      scheduleId: 'linus@contoso.com',
      scheduleItems: [busy('2026-11-24T14:00:00.0000000', '2026-11-24T15:00:00.0000000', 'oof')],
    });
  });

  async function ask(emails: ReadonlyArray<string>, optional: ReadonlyArray<string> = []): Promise<SchedulesResult> {
    return scheduler.schedules({
      calendarId: outlook.id,
      emails,
      optionalEmails: optional,
      start: '2026-11-24T00:00:00.000Z',
      end: '2026-11-27T00:00:00.000Z',
      durationMinutes: 60,
    });
  }

  it('shows each of three people’s busy times, and suggests a time that suits them all', async (): Promise<void> => {
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(outlook.id, {
        title: 'Focus',
        start: '2026-11-24T15:00:00.000Z',
        end: '2026-11-24T16:00:00.000Z',
      }),
    });

    const result: SchedulesResult = await ask(['ada@contoso.com', 'grace@contoso.com', 'Linus@Contoso.com']);

    expect(result.people.map((person: PersonSchedule): string => person.email)).toEqual([
      'ada@contoso.com',
      'grace@contoso.com',
      'linus@contoso.com',
    ]);
    expect(result.people[0]?.busy).toEqual([
      { start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T10:30:00.000Z', showAs: ShowAs.Busy },
    ]);
    expect(result.people[1]?.busy).toEqual([
      { start: '2026-11-24T11:00:00.000Z', end: '2026-11-24T12:00:00.000Z', showAs: ShowAs.Tentative },
    ]);
    expect(result.people[1]?.workingHours).toMatchObject({ start: 540, end: 1020, timeZone: 'America/New_York' });
    expect(result.people[2]?.busy).toEqual([
      { start: '2026-11-24T14:00:00.000Z', end: '2026-11-24T15:00:00.000Z', showAs: ShowAs.Away },
    ]);
    expect(result.mine).toMatchObject([{ start: '2026-11-24T15:00:00.000Z', end: '2026-11-24T16:00:00.000Z' }]);
    // Grace starts at 14:00 London time, Linus is away 14:00–15:00, the user is busy 15:00–16:00:
    // 16:00–17:00 is the first hour that suits everyone.
    expect(result.suggestions[0]).toEqual({ start: '2026-11-24T16:00:00.000Z', end: '2026-11-24T17:00:00.000Z' });
  });

  it('shows someone outside the organisation as unknown, never free, and leaves them out of the suggestion', async (): Promise<void> => {
    const result: SchedulesResult = await ask(['ada@contoso.com', 'someone@elsewhere.example']);

    expect(result.people[1]).toEqual({ email: 'someone@elsewhere.example', status: ScheduleStatus.Unknown, busy: [] });
    expect(result.suggestions[0]).toEqual({ start: '2026-11-24T10:30:00.000Z', end: '2026-11-24T11:30:00.000Z' });
  });

  it('lets an optional person’s busy time not hold the suggestion back', async (): Promise<void> => {
    const result: SchedulesResult = await ask(['ada@contoso.com'], ['ada@contoso.com']);

    expect(result.suggestions[0]).toEqual({ start: '2026-11-24T09:00:00.000Z', end: '2026-11-24T10:00:00.000Z' });
  });

  it('shows everyone as unknown when Outlook can’t be reached', async (): Promise<void> => {
    server.isOffline = true;

    const result: SchedulesResult = await ask(['ada@contoso.com']);

    expect(result.people).toEqual([{ email: 'ada@contoso.com', status: ScheduleStatus.Unknown, busy: [] }]);
  });

  it('shows everyone as unknown on Orbit’s own calendar, which can see nobody’s times', async (): Promise<void> => {
    const local: CalendarRecord = await bed.service.ensureLocalCalendar();

    const result: SchedulesResult = await scheduler.schedules({
      calendarId: local.id,
      emails: ['ada@contoso.com'],
      optionalEmails: [],
      start: '2026-11-24T00:00:00.000Z',
      end: '2026-11-25T00:00:00.000Z',
      durationMinutes: 30,
    });

    expect(result.people[0]?.status).toBe(ScheduleStatus.Unknown);
    expect(server.requests.some((request: { url: string }): boolean => request.url.endsWith('/getSchedule'))).toBe(
      false,
    );
  });
});
