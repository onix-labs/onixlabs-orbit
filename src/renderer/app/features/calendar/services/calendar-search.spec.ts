import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import type { SearchEventsRequest } from '@shared/calendar/requests/search-events-request';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { CheckedPreviewCalendar } from '../../../../../testing/checked-preview-calendar';
import { CheckedPreviewOrbitBridge } from '../../../../../testing/checked-preview-orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { CalendarSearch } from './calendar-search';

function titles(occurrences: ReadonlyArray<CalendarOccurrence>): ReadonlyArray<string> {
  return occurrences.map((occurrence: CalendarOccurrence): string => occurrence.title);
}

function eventId(value: string): CalendarEventId {
  if (!isCalendarEventId(value)) {
    throw new Error(value);
  }
  return value;
}

/** A calendar whose accounts' servers answer what the test sets, or fail. */
class AccountsCalendar extends CheckedPreviewCalendar {
  public found: SearchEventsResult = { upcoming: [], past: [] };
  public isOffline: boolean = false;
  public readonly asked: Array<string> = [];

  public override async searchAccounts(request: SearchEventsRequest): Promise<SearchEventsResult> {
    this.asked.push(request.text);
    await super.searchAccounts(request);
    if (this.isOffline) {
      throw new Error('Offline.');
    }
    return this.found;
  }
}

class AccountsBridge extends PreviewOrbitBridge {
  public override readonly calendar: AccountsCalendar = new AccountsCalendar();
}

/** An event as an account's server found it, years ago, beside one this computer keeps. */
async function foundOnServer(bridge: AccountsBridge, title: string, uid: string): Promise<CalendarOccurrence> {
  const [kept] = (await bridge.calendar.searchEvents({ text: 'dentist' })).upcoming;
  if (kept === undefined) {
    throw new Error('The preview has no dentist.');
  }
  return {
    ...kept,
    eventId: eventId(`event-${uid}`),
    uid,
    title,
    start: '2019-05-01T09:00:00.000Z',
    end: '2019-05-01T10:00:00.000Z',
  };
}

describe('CalendarSearch with accounts', (): void => {
  // The preview's week starts on the Monday of today; its Dentist is that Friday at 10:00. A Monday
  // morning keeps the Dentist upcoming, whatever day the tests run.
  beforeEach((): void => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-12-14T08:00:00'));
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  it('adds what the accounts found once this computer’s answer is in, in date order', async (): Promise<void> => {
    const bridge: AccountsBridge = new AccountsBridge();
    const old: CalendarOccurrence = await foundOnServer(bridge, 'Dentist in 2019', 'old-dentist');
    bridge.calendar.found = { upcoming: [], past: [old] };
    const search: CalendarSearch = new CalendarSearch(bridge);

    search.search('dentist');
    await search.run();

    expect(titles(search.result().upcoming)).toEqual(['Dentist']);
    expect(titles(search.result().past)).toEqual(['Dentist in 2019']);
    expect(search.isFromAccount(old)).toBe(true);
    expect(search.isFromAccount(search.result().upcoming[0] ?? old)).toBe(false);
    expect(search.isSearchingAccounts()).toBe(false);
  });

  it('shows an event this computer found once, though an account found it too', async (): Promise<void> => {
    const bridge: AccountsBridge = new AccountsBridge();
    const [kept] = (await bridge.calendar.searchEvents({ text: 'dentist' })).upcoming;
    bridge.calendar.found = {
      upcoming: kept === undefined ? [] : [{ ...kept, eventId: eventId('event-copy') }],
      past: [],
    };
    const search: CalendarSearch = new CalendarSearch(bridge);

    search.search('dentist');
    await search.run();

    expect(titles(search.result().upcoming)).toEqual(['Dentist']);
  });

  it('still shows what this computer found when the accounts can’t be reached', async (): Promise<void> => {
    const bridge: AccountsBridge = new AccountsBridge();
    bridge.calendar.isOffline = true;
    const search: CalendarSearch = new CalendarSearch(bridge);

    search.search('dentist');
    await search.run();

    expect(titles(search.result().upcoming)).toEqual(['Dentist']);
    expect(search.error()).toBeUndefined();
    expect(search.isSearchingAccounts()).toBe(false);
  });

  it('asks the accounts once for the same words, and again for new ones, dropping the old answer', async (): Promise<void> => {
    const bridge: AccountsBridge = new AccountsBridge();
    bridge.calendar.found = { upcoming: [], past: [await foundOnServer(bridge, 'Dentist in 2019', 'old-dentist')] };
    const search: CalendarSearch = new CalendarSearch(bridge);
    search.search('dentist');
    await search.run();
    await search.run();

    expect(bridge.calendar.asked).toEqual(['dentist']);

    bridge.calendar.found = { upcoming: [], past: [] };
    search.search('standup');

    expect(titles(search.result().past)).not.toContain('Dentist in 2019');
    expect(search.isFromAccount(await foundOnServer(bridge, 'Dentist in 2019', 'old-dentist'))).toBe(false);
    await search.run();
    expect(bridge.calendar.asked).toEqual(['dentist', 'standup']);
  });

  it('drops an answer for words that changed while it was asked', async (): Promise<void> => {
    const bridge: AccountsBridge = new AccountsBridge();
    bridge.calendar.found = { upcoming: [], past: [await foundOnServer(bridge, 'Dentist in 2019', 'old-dentist')] };
    const search: CalendarSearch = new CalendarSearch(bridge);
    search.search('dentist');

    const running: Promise<void> = search.run();
    search.search('standup');
    await running;

    expect(titles(search.result().past)).not.toContain('Dentist in 2019');
    search.clear();
  });
});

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
