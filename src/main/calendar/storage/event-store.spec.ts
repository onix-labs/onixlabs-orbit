import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { CalendarTestBed } from '../testing/calendar-test-bed';
import { draftOf } from '../testing/draft-of';
import type { CalendarRecord } from './calendar-record';

function weekly(changes: Partial<RecurrenceRule> = {}): RecurrenceRule {
  return {
    frequency: RecurrenceFrequency.Weekly,
    interval: 1,
    byDay: [],
    byMonthDay: [],
    byMonth: [],
    bySetPosition: [],
    weekStart: Weekday.Monday,
    ...changes,
  };
}

describe('EventStore', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
    local = await bed.service.ensureLocalCalendar();
  });

  async function titlesIn(start: string, end: string): Promise<ReadonlyArray<string>> {
    return (await bed.events.inRange([local.id], Date.parse(start), Date.parse(end)))
      .map((event: CalendarEvent): string => event.title)
      .sort();
  }

  async function add(title: string, start: string, recurrence?: RecurrenceRule): Promise<CalendarEvent> {
    return bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        title,
        start,
        end: new Date(Date.parse(start) + 3_600_000).toISOString(),
        recurrence,
      }),
    });
  }

  it('reads only the series that may have an occurrence in the range', async (): Promise<void> => {
    await add('Ended by count', '2020-01-06T10:00:00.000Z', weekly({ count: 3 }));
    await add('Ended by date', '2020-01-06T10:00:00.000Z', weekly({ until: '2021-01-01T00:00:00.000Z' }));
    await add('For ever', '2020-01-06T10:00:00.000Z', weekly());
    await add('Later', '2027-01-04T10:00:00.000Z', weekly());
    await add('Long count', '2020-01-06T10:00:00.000Z', weekly({ count: 500 }));
    await add('One-off', '2026-11-24T10:00:00.000Z');

    expect(await titlesIn('2026-11-23T00:00:00Z', '2026-11-30T00:00:00Z')).toEqual([
      'For ever',
      'Long count',
      'One-off',
    ]);
  });

  it('reads a changed occurrence that replaces one in the range, or was moved into it', async (): Promise<void> => {
    const series: CalendarEvent = await add('Review', '2026-01-05T10:00:00.000Z', weekly());
    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-11-23T10:00:00.000Z',
      draft: draftOf(local.id, {
        title: 'Review (moved out)',
        start: '2026-12-30T10:00:00.000Z',
        end: '2026-12-30T11:00:00.000Z',
      }),
    });
    await bed.service.saveEvent({
      eventId: series.id,
      scope: EditScope.Occurrence,
      occurrenceStart: '2026-03-02T10:00:00.000Z',
      draft: draftOf(local.id, {
        title: 'Review (March)',
        start: '2026-03-02T10:00:00.000Z',
        end: '2026-03-02T11:00:00.000Z',
      }),
    });

    expect(await titlesIn('2026-11-23T00:00:00Z', '2026-11-30T00:00:00Z')).toEqual(['Review', 'Review (moved out)']);
    expect(await titlesIn('2026-12-28T00:00:00Z', '2027-01-04T00:00:00Z')).toEqual(['Review', 'Review (moved out)']);
    expect(
      (await bed.service.listOccurrences(Date.parse('2026-11-23T00:00:00Z'), Date.parse('2026-11-30T00:00:00Z'))).map(
        (occurrence: { readonly title: string }): string => occurrence.title,
      ),
    ).toEqual([]);
  });

  it('still reads rows saved before series ends were recorded', async (): Promise<void> => {
    await add('Old series', '2020-01-06T10:00:00.000Z', weekly({ count: 3 }));
    await bed.database.transaction([
      { sql: 'UPDATE calendar_events SET series_end_ms = NULL, original_start_ms = NULL', parameters: [] },
    ]);

    expect(await titlesIn('2026-11-23T00:00:00Z', '2026-11-30T00:00:00Z')).toEqual(['Old series']);
  });
});
