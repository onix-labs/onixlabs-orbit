import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

import type { RemoteEvent } from '../providers/remote-event';
import type { CalendarRecord } from '../storage/calendar-record';
import type { EventRecord } from '../storage/event-record';
import { SyncState } from '../storage/sync-state';

/**
 * Turns an event a provider fetched into the row Orbit caches.
 * @param remote The event.
 * @param calendar Its calendar.
 * @param id The event's id in Orbit: the existing row's, or a new one.
 * @param now Now, for `updatedAt`.
 * @returns Returns the row.
 */
export function toEventRecord(
  remote: RemoteEvent,
  calendar: CalendarRecord,
  id: CalendarEventId,
  now: number,
): EventRecord {
  const { data } = remote;
  const event: CalendarEvent = {
    id,
    calendarId: calendar.id,
    uid: data.uid,
    title: data.title,
    location: data.location,
    notes: data.notes,
    notesHtml: data.notesHtml,
    onlineMeetingUrl: data.onlineMeetingUrl,
    isAllDay: data.isAllDay,
    start: data.start,
    end: data.end,
    timeZone: data.timeZone,
    endTimeZone: data.endTimeZone,
    recurrence: data.recurrence,
    exceptionDates: data.exceptionDates,
    recurrenceDates: data.recurrenceDates,
    recurrenceId: data.recurrenceId,
    isSeriesInstance: remote.isSeriesInstance,
    attendees: data.attendees,
    organizer: data.organizer,
    reminderMinutes: data.reminderMinutes,
    moreReminderMinutes: data.moreReminderMinutes,
    showAs: data.showAs,
    isPrivate: data.isPrivate,
    categories: data.categories,
    color: data.color,
    attachments: data.attachments,
    hasAttachments: data.hasAttachments,
    myResponse: data.myResponse,
    isInvitation: data.isInvitation,
    isReadOnly: calendar.isReadOnly,
    updatedAt: new Date(now).toISOString(),
  };
  return {
    event,
    remoteId: remote.remoteId,
    etag: remote.etag,
    seriesRemoteId: remote.seriesRemoteId,
    rawIcs: remote.rawIcs,
    syncState: SyncState.Synced,
  };
}
