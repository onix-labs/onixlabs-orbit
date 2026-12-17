import { describe, expect, it } from 'vitest';

import type { HolidayCalendar } from './holiday-calendar';
import { holidayCalendars } from './holiday-calendars';

/** The publishers whose holiday calendars were checked to serve an iCalendar file (#60). */
const publishers: ReadonlyArray<string> = ['calendar.google.com', 'www.gov.uk'];

function distinct(values: ReadonlyArray<string>): number {
  return new Set<string>(values).size;
}

describe('holidayCalendars', (): void => {
  it('offers each calendar once, by key, name and address', (): void => {
    expect(holidayCalendars.length).toBeGreaterThan(0);
    expect(distinct(holidayCalendars.map((calendar: HolidayCalendar): string => calendar.key))).toBe(
      holidayCalendars.length,
    );
    expect(distinct(holidayCalendars.map((calendar: HolidayCalendar): string => calendar.name))).toBe(
      holidayCalendars.length,
    );
    expect(distinct(holidayCalendars.map((calendar: HolidayCalendar): string => calendar.url))).toBe(
      holidayCalendars.length,
    );
  });

  it('names a real country for each, and keys it by that country', (): void => {
    const regions: Intl.DisplayNames = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

    for (const calendar of holidayCalendars) {
      expect(calendar.region, calendar.key).toMatch(/^[A-Z]{2}$/);
      expect(regions.of(calendar.region), calendar.key).toBeDefined();
      expect(calendar.key, calendar.key).toMatch(new RegExp(`^${calendar.region}(-[A-Z]+)?$`));
      expect(calendar.name.trim(), calendar.key).not.toBe('');
    }
  });

  it('subscribes over https, only to the publishers that were checked', (): void => {
    for (const calendar of holidayCalendars) {
      const url: URL = new URL(calendar.url);

      expect(url.protocol, calendar.key).toBe('https:');
      expect(publishers, calendar.key).toContain(url.hostname);
      expect(url.pathname, calendar.key).toMatch(/\.ics$/);
    }
  });

  it('lists the countries in alphabetical order', (): void => {
    const names: ReadonlyArray<string> = holidayCalendars.map((calendar: HolidayCalendar): string => calendar.name);

    expect(names).toEqual([...names].sort((a: string, b: string): number => a.localeCompare(b, 'en')));
  });
});
