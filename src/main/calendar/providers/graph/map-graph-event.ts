import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import { findMeetingLink } from '@shared/calendar/ical/find-meeting-link';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { formattedNotesOf } from '@shared/calendar/text/formatted-notes-of';
import { plainTextOfHtml } from '@shared/calendar/text/plain-text-of-html';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';

import type { RemoteEvent } from '../remote-event';
import type { GraphAttendeeDto } from './graph-attendee-dto';
import type { GraphDateTimeDto } from './graph-date-time-dto';
import type { GraphEventDto } from './graph-event-dto';
import { graphResponse } from './graph-response';

// Graph is asked for times in UTC, which it writes without an offset and with seven decimals.
function instantOf(value: GraphDateTimeDto): string {
  const match: RegExpExecArray | null = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})(\.\d+)?/.exec(value.dateTime);
  return match === null ? value.dateTime : new Date(`${match[1] ?? ''}Z`).toISOString();
}

const graphShowAs: ReadonlyMap<string, ShowAs> = new Map<string, ShowAs>([
  ['free', ShowAs.Free],
  ['tentative', ShowAs.Tentative],
  ['busy', ShowAs.Busy],
  ['oof', ShowAs.Away],
  ['workingElsewhere', ShowAs.Busy],
]);

function attendeeOf(dto: GraphAttendeeDto): CalendarAttendee {
  return {
    email: (dto.emailAddress?.address ?? '').toLowerCase(),
    name: dto.emailAddress?.name ?? '',
    response: graphResponse(dto.status?.response),
    isOptional: dto.type === 'optional',
  };
}

/**
 * Turns a Graph event, fetched with times in UTC, into Orbit's terms.
 * @param dto The event, as Graph sent it.
 * @param fallbackTimeZone The zone to use when Graph's original zone is one Orbit cannot place.
 * @returns Returns the event.
 */
export function mapGraphEvent(dto: GraphEventDto, fallbackTimeZone: string): RemoteEvent {
  const isAllDay: boolean = dto.isAllDay === true;
  const isOrganizer: boolean = dto.isOrganizer !== false;
  const attendees: ReadonlyArray<CalendarAttendee> = (dto.attendees ?? [])
    .filter((attendee: GraphAttendeeDto): boolean => attendee.type !== 'resource')
    .map(attendeeOf);
  // Notes come as HTML (asked for in the Prefer header), kept beside their text when formatted.
  const isHtml: boolean = dto.body?.contentType?.toLowerCase() === 'html';
  const content: string = dto.body?.content ?? dto.bodyPreview ?? '';
  const notes: string = isHtml ? plainTextOfHtml(content) : content;
  const location: string = dto.location?.displayName ?? '';
  const joinUrl: string =
    dto.onlineMeeting?.joinUrl ?? dto.onlineMeetingUrl ?? findMeetingLink(`${location}\n${notes}`) ?? '';
  const organizerAddress: string = dto.organizer?.emailAddress?.address ?? '';
  const startZone: string = ianaTimeZoneFor(dto.originalStartTimeZone ?? undefined) ?? fallbackTimeZone;
  const endZone: string | undefined = ianaTimeZoneFor(dto.originalEndTimeZone ?? undefined);
  const data: IcsEventData = {
    uid: dto.iCalUId ?? dto.id,
    title: dto.subject ?? '',
    location,
    notes: notes.trim(),
    notesHtml: isHtml ? formattedNotesOf(content) : undefined,
    onlineMeetingUrl: joinUrl,
    isAllDay,
    start: isAllDay ? dto.start.dateTime.slice(0, 10) : instantOf(dto.start),
    end: isAllDay ? dto.end.dateTime.slice(0, 10) : instantOf(dto.end),
    timeZone: startZone,
    endTimeZone: isAllDay || endZone === undefined || endZone === startZone ? undefined : endZone,
    exceptionDates: [],
    attendees,
    organizer:
      organizerAddress === ''
        ? undefined
        : { email: organizerAddress.toLowerCase(), name: dto.organizer?.emailAddress?.name ?? '' },
    reminderMinutes: dto.isReminderOn === true ? (dto.reminderMinutesBeforeStart ?? 15) : undefined,
    showAs: graphShowAs.get(dto.showAs ?? ''),
    isPrivate: dto.sensitivity === 'private' || dto.sensitivity === 'confidential' ? true : undefined,
    categories: (dto.categories ?? []).length === 0 ? undefined : (dto.categories ?? undefined),
    hasAttachments: dto.hasAttachments === true ? true : undefined,
    sequence: 0,
    isCancelled: dto.isCancelled === true,
    myResponse: isOrganizer ? ResponseStatus.None : graphResponse(dto.responseStatus?.response),
    isInvitation: !isOrganizer,
  };
  return {
    remoteId: dto.id,
    etag: dto['@odata.etag'] ?? undefined,
    seriesRemoteId: dto.seriesMasterId ?? undefined,
    data,
    isSeriesInstance: dto.type === 'occurrence' || dto.type === 'exception',
  };
}
