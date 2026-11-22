import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { parseRecurrenceRule } from '@shared/calendar/recurrence/parse-recurrence-rule';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CalendarRecord } from './storage/calendar-record';
import { CalendarStoreError } from './storage/calendar-store-error';
import { SyncState } from './storage/sync-state';
import { toIcsEventData } from './mapping/to-ics-event-data';
import { CalendarTestBed } from './testing/calendar-test-bed';
import { customPatterns } from './testing/custom-patterns';
import { draftOf } from './testing/draft-of';
import { draftOfEvent } from './testing/draft-of-event';
import { testAccounts } from './testing/test-accounts';

const weekly: RecurrenceRule = {
  frequency: RecurrenceFrequency.Weekly,
  interval: 1,
  count: 5,
  byDay: [],
  byMonthDay: [],
  byMonth: [],
  bySetPosition: [],
  weekStart: Weekday.Monday,
};

describe('CalendarService with a repeating event', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed(testAccounts).start();
    local = await bed.service.ensureLocalCalendar();
  });

  async function lines(calendarId: CalendarId = local.id): Promise<ReadonlyArray<string>> {
    const occurrences: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      Date.parse('2026-10-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    return occurrences
      .filter((occurrence: CalendarOccurrence): boolean => occurrence.calendarId === calendarId)
      .map((occurrence: CalendarOccurrence): string => `${occurrence.start} ${occurrence.title}`);
  }

  /**
   * A weekly 10:00 London meeting from the given Monday, with its second week changed (renamed) and
   * its third deleted.
   */
  async function seriesWithExceptions(start: string, end: string): Promise<CalendarEvent> {
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, { title: 'Review', start, end, recurrence: weekly }),
    });
    const occurrences: ReadonlyArray<CalendarOccurrence> = await bed.service.listOccurrences(
      Date.parse('2026-10-01T00:00:00Z'),
      Date.parse('2027-01-01T00:00:00Z'),
    );
    const second: CalendarOccurrence | undefined = occurrences[1];
    const third: CalendarOccurrence | undefined = occurrences[2];
    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: second?.occurrenceStart,
      draft: draftOf(local.id, { title: 'Review (with Sam)', start: second?.start ?? '', end: second?.end ?? '' }),
    });
    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: third?.occurrenceStart,
    });
    return bed.service.getEvent(series.id);
  }

  it('keeps a deleted week deleted and a changed week changed when the series moves an hour', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { start: '2026-11-16T11:00:00.000Z', end: '2026-11-16T12:00:00.000Z' }),
    });

    expect(await lines()).toEqual([
      '2026-11-16T11:00:00.000Z Review',
      '2026-11-23T11:00:00.000Z Review (with Sam)',
      '2026-12-07T11:00:00.000Z Review',
      '2026-12-14T11:00:00.000Z Review',
    ]);
  });

  it('moves its changed and deleted weeks a day later when the series moves from Monday to Tuesday', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { start: '2026-11-17T10:00:00.000Z', end: '2026-11-17T11:00:00.000Z' }),
    });

    expect(await lines()).toEqual([
      '2026-11-17T10:00:00.000Z Review',
      '2026-11-24T10:00:00.000Z Review (with Sam)',
      '2026-12-08T10:00:00.000Z Review',
      '2026-12-15T10:00:00.000Z Review',
    ]);
  });

  it('keeps them across the end of summer time', async (): Promise<void> => {
    // 10:00 in London: 09:00 UTC until 25 October, 10:00 UTC after.
    const series: CalendarEvent = await seriesWithExceptions('2026-10-19T09:00:00.000Z', '2026-10-19T10:00:00.000Z');

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { start: '2026-10-19T10:00:00.000Z', end: '2026-10-19T11:00:00.000Z' }),
    });

    expect(await lines()).toEqual([
      '2026-10-19T10:00:00.000Z Review',
      '2026-10-26T11:00:00.000Z Review (with Sam)',
      '2026-11-09T11:00:00.000Z Review',
      '2026-11-16T11:00:00.000Z Review',
    ]);
  });

  it('moves one occurrence to another calendar as a one-off, leaving the rest of the series', async (): Promise<void> => {
    const work: CalendarSummary = await bed.service.createCalendar('Work', CalendarColor.Green);
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');
    const fourth: CalendarOccurrence | undefined = (
      await bed.service.listOccurrences(Date.parse('2026-12-01T00:00:00Z'), Date.parse('2026-12-08T00:00:00Z'))
    )[0];

    const moved: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: fourth?.occurrenceStart,
      draft: draftOfEvent(series, { calendarId: work.id, start: fourth?.start ?? '', end: fourth?.end ?? '' }),
    });

    expect(moved.recurrence).toBeUndefined();
    expect(await lines(work.id)).toEqual(['2026-12-07T10:00:00.000Z Review']);
    expect(await lines()).toEqual([
      '2026-11-16T10:00:00.000Z Review',
      '2026-11-23T10:00:00.000Z Review (with Sam)',
      '2026-12-14T10:00:00.000Z Review',
    ]);
  });

  it('moves a whole series to another calendar with its changed and deleted weeks', async (): Promise<void> => {
    const work: CalendarSummary = await bed.service.createCalendar('Work', CalendarColor.Green);
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { calendarId: work.id }),
    });

    expect(await lines()).toEqual([]);
    expect(await lines(work.id)).toEqual([
      '2026-11-16T10:00:00.000Z Review',
      '2026-11-23T10:00:00.000Z Review (with Sam)',
      '2026-12-07T10:00:00.000Z Review',
      '2026-12-14T10:00:00.000Z Review',
    ]);
  });

  it('refuses to move a whole Outlook series, which would lose its changed occurrences', async (): Promise<void> => {
    const outlook: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: CalendarSourceKind.Microsoft,
      accountId: testAccounts[0]?.id,
      remoteId: 'AAMk-calendar',
      name: 'Calendar',
      color: CalendarColor.Teal,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(outlook);
    const instance: CalendarEvent = {
      ...(await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(local.id) })),
      id: bed.ids.eventId(),
      calendarId: outlook.id,
      isSeriesInstance: true,
    };
    await bed.events.save({
      event: instance,
      remoteId: 'AAMk-1',
      seriesRemoteId: 'AAMk-series',
      syncState: SyncState.Synced,
    });

    await expect(
      bed.service.saveEvent({
        eventId: instance.id,
        scope: EditScope.Series,
        draft: draftOfEvent(instance, { calendarId: local.id }),
      }),
    ).rejects.toBeInstanceOf(CalendarStoreError);
    expect((await bed.service.getEvent(instance.id)).calendarId).toBe(outlook.id);
  });

  it('changes "this and following", leaving earlier weeks untouched and carrying later exceptions', async (): Promise<void> => {
    // Weekly from 16 November: the 23rd changed, the 30th deleted; split from 7 December, an hour later.
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');
    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-12-14T10:00:00.000Z',
    });

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-12-07T10:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Review (new time)',
        start: '2026-12-07T11:00:00.000Z',
        end: '2026-12-07T12:00:00.000Z',
        recurrence: weekly,
      }),
    });

    expect(await lines()).toEqual([
      '2026-11-16T10:00:00.000Z Review',
      '2026-11-23T10:00:00.000Z Review (with Sam)',
      '2026-12-07T11:00:00.000Z Review (new time)',
    ]);
    const old: CalendarEvent = await bed.service.getEvent(series.id);
    expect(old.recurrence?.count).toBeUndefined();
    expect(old.recurrence?.until).toBe('2026-12-07T09:59:59.000Z');
  });

  it('keeps a counted series counted across the split', async (): Promise<void> => {
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Course',
        start: '2026-11-16T18:00:00.000Z',
        end: '2026-11-16T19:00:00.000Z',
        recurrence: weekly,
      }),
    });

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-11-30T18:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Course (room 2)',
        start: '2026-11-30T18:00:00.000Z',
        end: '2026-11-30T19:00:00.000Z',
      }),
    });

    expect(await lines()).toEqual([
      '2026-11-16T18:00:00.000Z Course',
      '2026-11-23T18:00:00.000Z Course',
      '2026-11-30T18:00:00.000Z Course (room 2)',
      '2026-12-07T18:00:00.000Z Course (room 2)',
      '2026-12-14T18:00:00.000Z Course (room 2)',
    ]);
  });

  it('splits across the end of summer time without moving either part on the wall clock', async (): Promise<void> => {
    // 10:00 in London every week from 12 October; split from 2 November (after the clocks went back).
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Review',
        start: '2026-10-12T09:00:00.000Z',
        end: '2026-10-12T10:00:00.000Z',
        recurrence: { ...weekly, count: 6 },
      }),
    });

    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-11-02T10:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Review (later)',
        start: '2026-11-02T11:00:00.000Z',
        end: '2026-11-02T12:00:00.000Z',
      }),
    });

    expect(await lines()).toEqual([
      '2026-10-12T09:00:00.000Z Review',
      '2026-10-19T09:00:00.000Z Review',
      '2026-10-26T10:00:00.000Z Review',
      '2026-11-02T11:00:00.000Z Review (later)',
      '2026-11-09T11:00:00.000Z Review (later)',
      '2026-11-16T11:00:00.000Z Review (later)',
    ]);
  });

  it('deletes "this and following"', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions('2026-11-16T10:00:00.000Z', '2026-11-16T11:00:00.000Z');

    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
    });

    expect(await lines()).toEqual(['2026-11-16T10:00:00.000Z Review']);
  });

  it.each(customPatterns)(
    'keeps %s on Orbit’s calendar and through an iCloud object',
    async (text: string): Promise<void> => {
      const rule: RecurrenceRule | undefined = parseRecurrenceRule(text, false, 'Europe/London');
      const saved: CalendarEvent = await bed.service.saveEvent({
        scope: EditScope.Series,
        draft: draftOf(local.id, {
          start: '2026-11-24T10:00:00.000Z',
          end: '2026-11-24T11:00:00.000Z',
          recurrence: rule,
        }),
      });
      const stored: CalendarEvent = await bed.service.getEvent(saved.id);
      const written: string = writeIcsCalendar([{ event: toIcsEventData(stored, 0) }], { now: 0 });
      const [read] = readIcsEvents(written, { fallbackTimeZone: 'UTC', ownEmails: [] }).events;

      expect(stored.recurrence === undefined ? undefined : formatRecurrenceRule(stored.recurrence)).toBe(text);
      expect(read?.recurrence === undefined ? undefined : formatRecurrenceRule(read.recurrence)).toBe(text);
    },
  );
});
