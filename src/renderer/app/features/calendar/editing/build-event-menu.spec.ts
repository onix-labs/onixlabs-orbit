import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { MenuEntry } from '@shared/popups/menu-entry';
import { describe, expect, it } from 'vitest';

import { sampleOccurrence } from '../../../../../testing/sample-occurrence';
import { buildEventMenu } from './build-event-menu';

const lunch: CalendarOccurrence = sampleOccurrence();

function calendar(id: string, name: string): CalendarSummary {
  if (!isCalendarId(id)) {
    throw new Error('Bad id.');
  }
  return {
    id,
    name,
    color: CalendarColor.Blue,
    source: CalendarSourceKind.Local,
    accountLabel: '',
    isVisible: true,
    isReadOnly: false,
  };
}

const calendars: ReadonlyArray<CalendarSummary> = [
  calendar('calendar-home', 'Home'),
  calendar('calendar-work', 'Work'),
];

function entry(entries: ReadonlyArray<MenuEntry>, id: string): MenuEntry | undefined {
  return entries.find((item: MenuEntry): boolean => item.id === id);
}

describe('buildEventMenu', (): void => {
  it('offers open, duplicate, copy, the calendars with the event’s ticked, and delete', (): void => {
    const entries: ReadonlyArray<MenuEntry> = buildEventMenu(lunch, calendars);

    expect(entries.map((item: MenuEntry): string => item.label)).toEqual([
      'Open',
      'Duplicate',
      'Copy',
      '',
      'Calendar',
      'Home',
      'Work',
      '',
      'Delete',
    ]);
    expect(entry(entries, 'calendar:calendar-home')?.checked).toBe(true);
    expect(entry(entries, 'calendar:calendar-work')?.disabled).toBe(false);
    expect(entry(entries, 'delete')?.disabled).toBe(false);
  });

  it('lets an invitation be duplicated and copied, but not moved or deleted', (): void => {
    const entries: ReadonlyArray<MenuEntry> = buildEventMenu({ ...lunch, isInvitation: true }, calendars);

    expect(entry(entries, 'duplicate')?.disabled).toBe(false);
    expect(entry(entries, 'calendar:calendar-work')?.disabled).toBe(true);
    expect(entry(entries, 'delete')?.disabled).toBe(true);
  });

  it('moves a repeating event to another calendar only from its window', (): void => {
    const entries: ReadonlyArray<MenuEntry> = buildEventMenu({ ...lunch, isRecurring: true }, calendars);

    expect(entry(entries, 'calendar:calendar-work')?.disabled).toBe(true);
    expect(entry(entries, 'delete')?.disabled).toBe(false);
  });

  it('leaves the calendars out when there is nowhere else to move it', (): void => {
    const entries: ReadonlyArray<MenuEntry> = buildEventMenu({ ...lunch, isReadOnly: true }, [
      calendar('calendar-home', 'Home'),
    ]);

    expect(entry(entries, 'calendars')).toBeUndefined();
    expect(entry(entries, 'delete')?.disabled).toBe(true);
  });
});
