import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { Weekday } from '@shared/calendar/time/weekday';
import { beforeEach, describe, expect, it } from 'vitest';

import { Migrator } from '../storage/migrator';
import type { Migration } from '../storage/migration';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import type { CalendarRecord } from './storage/calendar-record';
import { calendarMigrations } from './storage/calendar-migrations';
import { CalendarTestBed } from './testing/calendar-test-bed';
import { draftOf } from './testing/draft-of';

const hour: number = 3_600_000;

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

function titles(occurrences: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<string> {
  return occurrences.map((occurrence: CalendarOccurrence): string => occurrence.title);
}

describe('CalendarService.searchEvents', (): void => {
  let bed: CalendarTestBed;
  let local: CalendarRecord;
  let now: number;

  beforeEach(async (): Promise<void> => {
    bed = await new CalendarTestBed().start();
    local = await bed.service.ensureLocalCalendar();
    now = bed.clock.now();
  });

  async function add(start: string, changes: Partial<EventDraft> = {}): Promise<CalendarEvent> {
    return bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(local.id, {
        start,
        end: new Date(Date.parse(start) + hour).toISOString(),
        ...changes,
      }),
    });
  }

  async function search(text: string): Promise<SearchEventsResult> {
    return bed.service.searchEvents(text, now);
  }

  it('finds an event by a word in its notes', async (): Promise<void> => {
    await add('2026-12-01T10:00:00.000Z', { title: 'Check-up', notes: 'Bring the X-ray from the orthodontist' });
    await add('2026-12-02T10:00:00.000Z', { title: 'Lunch', notes: 'Somewhere new' });

    const result: SearchEventsResult = await search('orthodontist');

    expect(titles(result.upcoming)).toEqual(['Check-up']);
    expect(result.past).toEqual([]);
  });

  it('finds an event by its location, or by part of an attendee’s name or address', async (): Promise<void> => {
    await add('2026-12-01T10:00:00.000Z', { title: 'Check-up', location: 'Smile Clinic, Leeds' });
    await add('2026-12-03T10:00:00.000Z', {
      title: 'Planning',
      attendees: [{ name: 'Priya Natarajan', email: 'priya@example.org', isOptional: false }],
    });

    expect(titles((await search('leeds')).upcoming)).toEqual(['Check-up']);
    expect(titles((await search('nataraj')).upcoming)).toEqual(['Planning']);
    expect(titles((await search('priya@example')).upcoming)).toEqual(['Planning']);
  });

  it('needs every word, each as the start of a word', async (): Promise<void> => {
    await add('2026-12-01T10:00:00.000Z', { title: 'Dentist', location: 'Smile Clinic' });

    expect(titles((await search('dent smi')).upcoming)).toEqual(['Dentist']);
    expect(titles((await search('dentist hospital')).upcoming)).toEqual([]);
  });

  it('shows a repeating event once, at its next occurrence', async (): Promise<void> => {
    await add('2026-01-05T10:00:00.000Z', { title: 'Team review', recurrence: weekly() });

    const result: SearchEventsResult = await search('review');

    expect(result.upcoming).toHaveLength(1);
    expect(result.past).toEqual([]);
    expect(result.upcoming[0]?.start).toBe('2026-11-23T10:00:00.000Z');
    expect(result.upcoming[0]?.isRecurring).toBe(true);
  });

  it('shows a series that has ended once, at its last occurrence', async (): Promise<void> => {
    await add('2026-01-05T10:00:00.000Z', { title: 'Course', recurrence: weekly({ count: 4 }) });

    const result: SearchEventsResult = await search('course');

    expect(result.upcoming).toEqual([]);
    expect(result.past.map((occurrence: CalendarOccurrence): string => occurrence.start)).toEqual([
      '2026-01-26T10:00:00.000Z',
    ]);
  });

  it('lists those to come earliest first and those that have been latest first', async (): Promise<void> => {
    await add('2027-03-01T10:00:00.000Z', { title: 'Dentist in March' });
    await add('2026-11-25T10:00:00.000Z', { title: 'Dentist next week' });
    await add('2025-06-01T10:00:00.000Z', { title: 'Dentist last summer' });
    await add('2026-10-01T10:00:00.000Z', { title: 'Dentist last month' });

    const result: SearchEventsResult = await search('dentist');

    expect(titles(result.upcoming)).toEqual(['Dentist next week', 'Dentist in March']);
    expect(titles(result.past)).toEqual(['Dentist last month', 'Dentist last summer']);
  });

  it('counts an event under way as to come', async (): Promise<void> => {
    await add(new Date(now - hour / 2).toISOString(), { title: 'Stand-up' });

    expect(titles((await search('stand')).upcoming)).toEqual(['Stand-up']);
  });

  it('leaves out calendars that are switched off', async (): Promise<void> => {
    const other: CalendarRecord = {
      id: bed.ids.calendarId(),
      source: local.source,
      name: 'Hidden',
      color: CalendarColor.Rose,
      isVisible: false,
      isReadOnly: false,
      sortOrder: 1,
    };
    await bed.calendars.save(other);
    await bed.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(other.id, { title: 'Secret dentist' }),
    });
    await add('2026-11-24T10:00:00.000Z', { title: 'Dentist' });

    expect(titles((await search('dentist')).upcoming)).toEqual(['Dentist']);
  });

  it('follows changes and deletions', async (): Promise<void> => {
    const event: CalendarEvent = await add('2026-12-01T10:00:00.000Z', { title: 'Dentist' });
    await bed.service.saveEvent({
      eventId: event.id,
      scope: EditScope.Series,
      draft: draftOf(local.id, { title: 'Optician', start: event.start, end: event.end }),
    });

    expect(titles((await search('dentist')).upcoming)).toEqual([]);
    expect(titles((await search('optician')).upcoming)).toEqual(['Optician']);

    await bed.service.deleteEvent({ eventId: event.id, scope: EditScope.Series });

    expect(titles((await search('optician')).upcoming)).toEqual([]);
  });

  it('forgets the events of a calendar that is removed', async (): Promise<void> => {
    const other: CalendarRecord = { ...local, id: bed.ids.calendarId(), name: 'Other', sortOrder: 1 };
    await bed.calendars.save(other);
    await bed.service.saveEvent({ scope: EditScope.Series, draft: draftOf(other.id, { title: 'Dentist' }) });

    await bed.service.deleteCalendar(other.id);

    expect(titles((await search('dentist')).upcoming)).toEqual([]);
    expect(await bed.database.query('SELECT COUNT(*) AS n FROM calendar_events_fts', [])).toEqual([{ n: 0 }]);
  });

  it('treats search syntax as plain words', async (): Promise<void> => {
    await add('2026-12-01T10:00:00.000Z', { title: 'Dentist' });

    expect(titles((await search('"dentist NEAR( OR *')).upcoming)).toEqual([]);
    expect(titles((await search('"dentist')).upcoming)).toEqual(['Dentist']);
    expect(await search('  -- ')).toEqual({ upcoming: [], past: [] });
  });

  it('indexes the events kept before search was added', async (): Promise<void> => {
    const database: CalendarTestBed = new CalendarTestBed();
    const before: ReadonlyArray<Migration> = calendarMigrations.filter(
      (migration: Migration): boolean => migration.version < 305,
    );
    await new Migrator(database.database, [...orbitMigrations, ...before]).migrate();
    const calendar: CalendarRecord = await database.service.ensureLocalCalendar();
    await database.service.saveEvent({
      scope: EditScope.Series,
      draft: draftOf(calendar.id, { title: 'Old dentist', notes: 'Kept before the index' }),
    });

    await database.start();

    expect(titles((await database.service.searchEvents('index', now)).upcoming)).toEqual(['Old dentist']);
  });
});
