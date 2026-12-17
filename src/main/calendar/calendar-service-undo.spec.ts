import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import type { CalendarRecord } from './storage/calendar-record';
import { CalendarStoreError } from './storage/calendar-store-error';
import type { EventRecord } from './storage/event-record';
import { SyncState } from './storage/sync-state';
import { CalendarTestBed } from './testing/calendar-test-bed';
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

/** What a series is, without when it was last touched. */
function contentOf(records: ReadonlyArray<EventRecord>): ReadonlyArray<CalendarEvent> {
  return records
    .map((record: EventRecord): CalendarEvent => ({ ...record.event, updatedAt: '' }))
    .sort((left: CalendarEvent, right: CalendarEvent): number => left.id.localeCompare(right.id));
}

describe('CalendarService putting a series back as it was', (): void => {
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

  async function seriesOf(event: CalendarEvent): Promise<ReadonlyArray<CalendarEvent>> {
    return contentOf(await bed.events.series(event.calendarId, event.uid));
  }

  /** A weekly Monday 10:00 meeting from 16 November: the 23rd renamed, the 30th deleted. */
  async function seriesWithExceptions(): Promise<CalendarEvent> {
    const series: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title: 'Review',
        start: '2026-11-16T10:00:00.000Z',
        end: '2026-11-16T11:00:00.000Z',
        recurrence: weekly,
      }),
    });
    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
      draft: draftOf(local.id, {
        title: 'Review (with Sam)',
        start: '2026-11-23T10:00:00.000Z',
        end: '2026-11-23T11:00:00.000Z',
      }),
    });
    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-30T10:00:00.000Z',
    });
    return bed.service.getEvent(series.id);
  }

  const original: ReadonlyArray<string> = [
    '2026-11-16T10:00:00.000Z Review',
    '2026-11-23T10:00:00.000Z Review (with Sam)',
    '2026-12-07T10:00:00.000Z Review',
    '2026-12-14T10:00:00.000Z Review',
  ];

  it('takes back a change to one date, leaving no changed copy of it behind', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    const changed: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-12-07T10:00:00.000Z',
      draft: draftOfEvent(series, { start: '2026-12-08T15:00:00.000Z', end: '2026-12-08T16:00:00.000Z' }),
    });
    await bed.service.restoreSeries(keptId ?? '', changed.id);

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
  });

  it('takes back deleting one date', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
    });
    await bed.service.restoreSeries(keptId ?? '');

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
  });

  it('takes back "this and following", removing the series split off and restoring the later exceptions', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    const split: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Review (new time)',
        start: '2026-11-23T11:00:00.000Z',
        end: '2026-11-23T12:00:00.000Z',
        recurrence: weekly,
      }),
    });
    expect(await lines()).not.toEqual(original);
    await bed.service.restoreSeries(keptId ?? '', split.id);

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
    expect(await bed.events.get(split.id)).toBeUndefined();
  });

  it('takes back deleting "this and following"', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    await bed.service.deleteEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
    });
    await bed.service.restoreSeries(keptId ?? '');

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
  });

  it('takes back deleting the whole series, under the ids it had', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    await bed.service.deleteEvent({ eventId: series.id, scope: EditScope.Series });
    expect(await lines()).toEqual([]);
    await bed.service.restoreSeries(keptId ?? '');

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
  });

  it('takes back moving the whole series an hour later, exceptions and all', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const before: ReadonlyArray<CalendarEvent> = await seriesOf(series);
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    const moved: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { start: '2026-11-16T11:00:00.000Z', end: '2026-11-16T12:00:00.000Z' }),
    });
    await bed.service.restoreSeries(keptId ?? '', moved.id);

    expect(await lines()).toEqual(original);
    expect(await seriesOf(series)).toEqual(before);
  });

  it('takes back moving the series to another calendar, removing the copy there', async (): Promise<void> => {
    const work: CalendarSummary = await bed.service.createCalendar('Work', CalendarColor.Green);
    const series: CalendarEvent = await seriesWithExceptions();
    const keptId: string | undefined = await bed.service.keepSeries(series.id);

    const moved: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Series,
      draft: draftOfEvent(series, { calendarId: work.id }),
    });
    await bed.service.restoreSeries(keptId ?? '', moved.id);

    expect(await lines()).toEqual(original);
    expect(await lines(work.id)).toEqual([]);
  });

  it('can do the change again after taking it back, and take that back too', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const keptId: string | undefined = await bed.service.keepSeries(series.id);
    const split: () => Promise<CalendarEvent> = async (): Promise<CalendarEvent> =>
      bed.service.saveEvent({
        eventId: series.id,
        scope: EditScope.Following,
        occurrenceStart: '2026-12-07T10:00:00.000Z',
        draft: draftOfEvent(series, {
          title: 'Later',
          start: '2026-12-07T10:00:00.000Z',
          end: '2026-12-07T11:00:00.000Z',
        }),
      });

    await bed.service.restoreSeries(keptId ?? '', (await split()).id);
    const again: CalendarEvent = await split();
    expect(await lines()).toEqual([
      '2026-11-16T10:00:00.000Z Review',
      '2026-11-23T10:00:00.000Z Review (with Sam)',
      '2026-12-07T10:00:00.000Z Later',
      '2026-12-14T10:00:00.000Z Later',
    ]);
    await bed.service.restoreSeries(keptId ?? '', again.id);

    expect(await lines()).toEqual(original);
  });

  it('refuses, changing nothing, when the event the change made has gone since', async (): Promise<void> => {
    const series: CalendarEvent = await seriesWithExceptions();
    const keptId: string | undefined = await bed.service.keepSeries(series.id);
    const split: CalendarEvent = await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Following,
      occurrenceStart: '2026-12-07T10:00:00.000Z',
      draft: draftOfEvent(series, {
        title: 'Later',
        start: '2026-12-07T10:00:00.000Z',
        end: '2026-12-07T11:00:00.000Z',
      }),
    });
    await bed.service.deleteEvent({ eventId: split.id, scope: EditScope.Series });
    const now: ReadonlyArray<string> = await lines();

    await expect(bed.service.restoreSeries(keptId ?? '', split.id)).rejects.toBeInstanceOf(CalendarStoreError);
    await expect(bed.service.restoreSeries('never-kept')).rejects.toBeInstanceOf(CalendarStoreError);
    expect(await lines()).toEqual(now);
  });

  it('keeps nothing of an Outlook series, which only Outlook can expand', async (): Promise<void> => {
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

    expect(await bed.service.keepSeries(instance.id)).toBeUndefined();
  });
});
