import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import { ResponseStatus } from '@shared/calendar/models/response-status';

import type { RemoteEvent } from '../providers/remote-event';

/**
 * A fetched event for tests.
 * @param remoteId The server's id.
 * @param data What the test sets.
 * @returns Returns the event.
 */
export function remoteEventOf(remoteId: string, data: Partial<IcsEventData> = {}): RemoteEvent {
  return {
    remoteId,
    etag: 'etag-1',
    isSeriesInstance: false,
    data: {
      uid: `uid-${remoteId}`,
      title: 'Planning',
      location: '',
      notes: '',
      onlineMeetingUrl: '',
      isAllDay: false,
      start: '2026-11-23T10:00:00.000Z',
      end: '2026-11-23T11:00:00.000Z',
      timeZone: 'Europe/London',
      exceptionDates: [],
      attendees: [],
      sequence: 0,
      isCancelled: false,
      myResponse: ResponseStatus.None,
      isInvitation: false,
      ...data,
    },
  };
}
