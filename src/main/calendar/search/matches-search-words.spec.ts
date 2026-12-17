import { CalendarColor } from '@shared/calendar/models/calendar-color';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { describe, expect, it } from 'vitest';

import { toEventRecord } from '../mapping/to-event-record';
import type { CalendarRecord } from '../storage/calendar-record';
import { IdSource } from '../support/id-source';
import { remoteEventOf } from '../testing/remote-event-of';
import { matchesSearchWords } from './matches-search-words';

const ids: IdSource = new IdSource();
const calendar: CalendarRecord = {
  id: ids.calendarId(),
  source: CalendarSourceKind.Google,
  name: 'Home',
  color: CalendarColor.Blue,
  isVisible: true,
  isReadOnly: false,
  sortOrder: 0,
};

function eventOf(data: Partial<IcsEventData>): CalendarEvent {
  return toEventRecord(remoteEventOf('one', data), calendar, ids.eventId(), 0).event;
}

describe('matchesSearchWords', (): void => {
  it('finds each word at the start of a word in the title, place, notes or people', (): void => {
    const event: CalendarEvent = eventOf({
      title: 'Check-up',
      location: 'Smile Studio',
      notes: 'Bring the X-ray',
      attendees: [
        { email: 'zoe@dentist.example', name: 'Zoë Hart', response: ResponseStatus.Accepted, isOptional: false },
      ],
    });

    expect(matchesSearchWords(event, ['smi', 'x', 'zoe', 'dentist'])).toBe(true);
  });

  it('wants every word, and each at the start of a word', (): void => {
    const event: CalendarEvent = eventOf({ title: 'Accident report' });

    expect(matchesSearchWords(event, ['dent'])).toBe(false);
    expect(matchesSearchWords(event, ['acc', 'lunch'])).toBe(false);
    expect(matchesSearchWords(event, ['ACC', 'rep'])).toBe(true);
  });
});
