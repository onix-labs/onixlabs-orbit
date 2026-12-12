import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { describe, expect, it } from 'vitest';

import type { NotifyAttendeesData } from './notify-attendees-data';
import { notifyQuestionOf } from './notify-question-of';

function eventId(value: string): CalendarEventId {
  if (!isCalendarEventId(value)) {
    throw new Error(value);
  }
  return value;
}

function calendarId(value: string): CalendarId {
  if (!isCalendarId(value)) {
    throw new Error(value);
  }
  return value;
}

function meeting(changes: Partial<CalendarEvent> = {}): CalendarEvent {
  return {
    id: eventId('event-1'),
    calendarId: calendarId('calendar-1'),
    uid: 'uid-1',
    title: 'Planning',
    location: '',
    notes: '',
    onlineMeetingUrl: '',
    isAllDay: false,
    start: '2026-11-24T10:00:00.000Z',
    end: '2026-11-24T11:00:00.000Z',
    timeZone: 'Europe/London',
    exceptionDates: [],
    isSeriesInstance: false,
    attendees: [
      { email: 'ada@example.com', name: 'Ada', isOptional: false, response: ResponseStatus.Accepted },
      { email: 'grace@example.com', name: '', isOptional: true, response: ResponseStatus.NeedsAction },
    ],
    organizer: { email: 'me@example.com', name: 'Me' },
    myResponse: ResponseStatus.None,
    isInvitation: false,
    isReadOnly: false,
    updatedAt: '2026-11-20T09:00:00.000Z',
    ...changes,
  };
}

describe('notifyQuestionOf', (): void => {
  it('asks whether to send an update for a Google meeting, which can be changed quietly', (): void => {
    const question: NotifyAttendeesData | undefined = notifyQuestionOf(meeting(), CalendarSourceKind.Google, 'save', 2);

    expect(question).toEqual({
      heading: 'Send an update to attendees?',
      message: '2 people will get the meeting as it now is.',
      sendLabel: 'Send',
      canSkip: true,
      isDestructive: false,
    });
  });

  it('asks before deleting a meeting on Orbit’s own calendar that it sends itself', (): void => {
    expect(notifyQuestionOf(meeting(), CalendarSourceKind.Local, 'delete', 0)).toMatchObject({
      heading: 'Send a cancellation to attendees?',
      canSkip: true,
      isDestructive: true,
    });
  });

  it('asks before deleting an Outlook meeting, which always tells its people', (): void => {
    expect(notifyQuestionOf(meeting(), CalendarSourceKind.Microsoft, 'delete', 0)).toEqual({
      heading: 'Cancel “Planning” for everyone?',
      message: 'Outlook tells the 2 people on this meeting that it is cancelled.',
      sendLabel: 'Delete and Tell Them',
      canSkip: false,
      isDestructive: true,
    });
  });

  it('asks nothing when saving an Outlook meeting, nor for an event nobody is on', (): void => {
    expect(notifyQuestionOf(meeting(), CalendarSourceKind.Microsoft, 'save', 2)).toBeUndefined();
    expect(notifyQuestionOf(meeting({ attendees: [] }), CalendarSourceKind.Google, 'save', 0)).toBeUndefined();
    expect(notifyQuestionOf(undefined, CalendarSourceKind.Google, 'save', 2)).toBeUndefined();
  });

  it('asks nothing about someone else’s invitation', (): void => {
    expect(notifyQuestionOf(meeting({ isInvitation: true }), CalendarSourceKind.Google, 'delete', 0)).toBeUndefined();
  });

  it('asks nothing when saving a meeting of Orbit’s own that has no organiser yet: the first invitations go', (): void => {
    expect(notifyQuestionOf(meeting({ organizer: undefined }), CalendarSourceKind.Local, 'save', 2)).toBeUndefined();
  });
});
