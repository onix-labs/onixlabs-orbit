import { performance } from 'node:perf_hooks';

import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { EditScope } from '@shared/calendar/models/edit-scope';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeAll, describe, expect, it } from 'vitest';

import type { CalendarRecord } from './storage/calendar-record';
import type { EventRecord } from './storage/event-record';
import { SyncState } from './storage/sync-state';
import { CalendarTestBed } from './testing/calendar-test-bed';
import { draftOf } from './testing/draft-of';

const day: number = 86_400_000;
const eventCount: number = 10_000;
/**
 * A person notices a wait from about a tenth of a second; the test allows more, so a busy test
 * machine does not fail it, and prints what each search took.
 */
const budget: number = 250;
const people: ReadonlyArray<string> = ['Priya', 'Tom', 'Aisha', 'Mateo', 'Hannah', 'Kenji', 'Zoë', 'Olu'];
const places: ReadonlyArray<string> = ['Leeds', 'Room 4', 'Café Nero', 'Teams', 'Home', 'Manchester office'];
const subjects: ReadonlyArray<string> = ['Planning', 'Review', 'Lunch', 'Dentist', 'Gym', '1:1', 'Retro', 'Call'];

function pick(values: ReadonlyArray<string>, index: number): string {
  return values[index % values.length] ?? '';
}

describe('CalendarService.searchEvents with 10,000 events', (): void => {
  let bed: CalendarTestBed;
  let now: number;

  /**
   * The fastest of three searches: a slow search is slow every time, while another suite briefly
   * taking the machine slows only one of them.
   */
  async function timed(text: string): Promise<number> {
    let fastest: number = Number.POSITIVE_INFINITY;
    for (let attempt: number = 0; attempt < 3; attempt++) {
      const started: number = performance.now();
      await bed.service.searchEvents(text, now);
      fastest = Math.min(fastest, performance.now() - started);
    }
    console.info(`Searching ${String(eventCount)} events for "${text}" took ${fastest.toFixed(1)} ms at best`);
    return fastest;
  }

  beforeAll(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
    now = bed.clock.now();
    const local: CalendarRecord = await bed.service.ensureLocalCalendar();
    const template: CalendarEvent = await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id),
    });
    // One in twenty repeats weekly; all are spread over three years either side of today.
    const records: ReadonlyArray<EventRecord> = Array.from(
      { length: eventCount },
      (_: unknown, index: number): EventRecord => {
        const start: number = now + (((index * 7919) % (6 * 365)) - 3 * 365) * day;
        const person: string = pick(people, index);
        const event: CalendarEvent = {
          ...template,
          id: bed.ids.eventId(),
          uid: bed.ids.uid(),
          title: `${pick(subjects, index)} ${String(index)}`,
          location: pick(places, index * 3),
          notes: `Agenda item ${String(index)}; meeting notes follow.`,
          start: new Date(start).toISOString(),
          end: new Date(start + 3_600_000).toISOString(),
          recurrence:
            index % 20 === 0
              ? {
                  frequency: RecurrenceFrequency.Weekly,
                  interval: 1,
                  byDay: [],
                  byMonthDay: [],
                  byMonth: [],
                  bySetPosition: [],
                  weekStart: Weekday.Monday,
                }
              : undefined,
          attendees: [
            {
              name: person,
              email: `${person.toLowerCase()}@example.org`,
              response: ResponseStatus.Accepted,
              isOptional: false,
            },
          ],
        };
        return { event, syncState: SyncState.Synced };
      },
    );
    await bed.events.saveAll(records);
    // The window has drawn the calendar before anyone searches it, so the code that reads and
    // expands events is warm (the first few hundred events read in a process take ~0.4 s, most of
    // it the checking schema getting going, whether a view or a search reads them).
    await bed.service.listOccurrences(now - 42 * day, now + 42 * day);
    await timed('lunch');
  }, 60_000);

  it('finds a rare word without a visible wait', async (): Promise<void> => {
    const elapsed: number = await timed('item 4242');

    expect(elapsed).toBeLessThan(budget);
    const result: SearchEventsResult = await bed.service.searchEvents('item 4242', now);
    expect(result.upcoming.length + result.past.length).toBe(1);
  });

  it('finds a word every event has without a visible wait', async (): Promise<void> => {
    const elapsed: number = await timed('meeting');
    const result: SearchEventsResult = await bed.service.searchEvents('meeting', now);

    expect(elapsed).toBeLessThan(budget);
    expect(result.upcoming).toHaveLength(100);
    expect(result.past).toHaveLength(100);
  });

  it('finds the start of a word in many events without a visible wait', async (): Promise<void> => {
    const elapsed: number = await timed('pri');

    expect(elapsed).toBeLessThan(budget);
  });
});
