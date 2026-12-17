import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import { Weekday } from '@shared/calendar/time/weekday';
import { describe, expect, it } from 'vitest';

import type { EventTimes } from './event-times';
import { saveUndoRefusal } from './save-undo-refusal';

function calendar(value: string): CalendarId {
  if (!isCalendarId(value)) {
    throw new Error('Bad id.');
  }
  return value;
}

const outlook: CalendarId = calendar('calendar-outlook');
const before: EventTimes = { start: '2026-12-11T12:00:00.000Z', end: '2026-12-11T13:00:00.000Z', isAllDay: false };

function request(scope: EditScope, changes: Partial<EventDraft> = {}, repeatChanged?: boolean): SaveEventRequest {
  return {
    scope,
    repeatChanged,
    draft: {
      calendarId: outlook,
      title: 'Standup (room 4)',
      location: '',
      notes: '',
      onlineMeetingUrl: '',
      timeZone: 'UTC',
      attendees: [],
      ...before,
      ...changes,
    },
  };
}

describe('saveUndoRefusal', (): void => {
  it('lets one date of an Outlook series be undone, however it changed', (): void => {
    expect(
      saveUndoRefusal(
        request(EditScope.Occurrence, { start: '2026-12-11T15:00:00.000Z', end: '2026-12-11T16:00:00.000Z' }),
        before,
        outlook,
        'Outlook',
      ),
    ).toBeUndefined();
  });

  it('refuses one date moved to another calendar, which leaves the series', (): void => {
    expect(
      saveUndoRefusal(
        request(EditScope.Occurrence, { calendarId: calendar('calendar-home') }),
        before,
        outlook,
        'Outlook',
      ),
    ).toContain('moved out of a series');
  });

  it('refuses "this and following", which cuts the series short', (): void => {
    expect(saveUndoRefusal(request(EditScope.Following), before, outlook, 'Google Calendar')).toMatch(
      /^Google Calendar can’t put back a series once it is cut short/,
    );
  });

  it('lets the whole series be undone when only its details changed', (): void => {
    expect(saveUndoRefusal(request(EditScope.Series, {}, false), before, outlook, 'Outlook')).toBeUndefined();
  });

  it('refuses the whole series given new times or a new repeat, which drops its changed dates', (): void => {
    const later: SaveEventRequest = request(EditScope.Series, {
      start: '2026-12-11T13:00:00.000Z',
      end: '2026-12-11T14:00:00.000Z',
    });
    const daily: SaveEventRequest = request(
      EditScope.Series,
      {
        recurrence: {
          frequency: RecurrenceFrequency.Daily,
          interval: 1,
          byDay: [],
          byMonthDay: [],
          byMonth: [],
          bySetPosition: [],
          weekStart: Weekday.Monday,
        },
      },
      true,
    );

    expect(saveUndoRefusal(later, before, outlook, 'Outlook')).toContain('times or repeat');
    expect(saveUndoRefusal(daily, before, outlook, 'Outlook')).toContain('times or repeat');
    expect(saveUndoRefusal(request(EditScope.Series, {}, true), before, outlook, 'Outlook')).toContain(
      'times or repeat',
    );
  });
});
