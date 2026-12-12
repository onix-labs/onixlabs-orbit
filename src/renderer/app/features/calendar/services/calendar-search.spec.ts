import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { describe, expect, it } from 'vitest';

import { CheckedPreviewOrbitBridge } from '../../../../../testing/checked-preview-orbit-bridge';
import { CalendarSearch } from './calendar-search';

function titles(occurrences: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<string> {
  return occurrences.map((occurrence: CalendarOccurrence): string => occurrence.title);
}

describe('CalendarSearch', (): void => {
  it('finds events by their place, each once', async (): Promise<void> => {
    const search: CalendarSearch = new CalendarSearch(new CheckedPreviewOrbitBridge());

    search.search('smile studio');
    await search.run();

    expect(search.isActive()).toBe(true);
    expect(search.isSearching()).toBe(false);
    expect([...titles(search.result().upcoming), ...titles(search.result().past)]).toEqual(['Dentist']);
  });

  it('shows a repeating event once, at its next occurrence', async (): Promise<void> => {
    const search: CalendarSearch = new CalendarSearch(new CheckedPreviewOrbitBridge());

    search.search('standup');
    await search.run();

    expect(titles(search.result().upcoming)).toEqual(['Standup']);
    expect(search.result().upcoming[0]?.isRecurring).toBe(true);
  });

  it('finds nothing in calendars that are switched off', async (): Promise<void> => {
    const bridge: CheckedPreviewOrbitBridge = new CheckedPreviewOrbitBridge();
    const search: CalendarSearch = new CalendarSearch(bridge);
    for (const calendar of await bridge.calendar.listCalendars()) {
      await bridge.calendar.updateCalendar({ calendarId: calendar.id, isVisible: false });
    }

    search.search('dentist');
    await search.run();

    expect(search.result()).toEqual({ upcoming: [], past: [] });
  });

  it('stops searching when the words are cleared', async (): Promise<void> => {
    const search: CalendarSearch = new CalendarSearch(new CheckedPreviewOrbitBridge());
    search.search('dentist');
    await search.run();

    search.clear();

    expect(search.isActive()).toBe(false);
    expect(search.isSearching()).toBe(false);
    expect(search.result()).toEqual({ upcoming: [], past: [] });
  });
});
