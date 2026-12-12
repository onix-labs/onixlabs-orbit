import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import { findMeetingLink } from '@shared/calendar/ical/find-meeting-link';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { ReminderLeads } from '@shared/calendar/models/reminder-leads';
import { reminderLeadsOf } from '@shared/calendar/models/reminder-leads-of';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import { formattedNotesOf } from '@shared/calendar/text/formatted-notes-of';
import { plainTextOfHtml } from '@shared/calendar/text/plain-text-of-html';
import { isTimeZone } from '@shared/calendar/time/is-time-zone';

import type { RemoteEvent } from '../remote-event';
import type { GoogleAttachmentDto } from './google-attachment-dto';
import type { GoogleAttendeeDto } from './google-attendee-dto';
import type { GoogleCalendarContext } from './google-calendar-context';
import { calendarColorOfGoogle } from './google-event-colors';
import type { GoogleEventDto } from './google-event-dto';
import { googleJoinUrlOf } from './google-join-url-of';
import type { GoogleReminderDto } from './google-reminder-dto';
import { googleResponse } from './google-response';
import { googleTimeOf } from './google-time-of';

function attendeeOf(dto: GoogleAttendeeDto): CalendarAttendee {
  return {
    email: (dto.email ?? '').toLowerCase(),
    name: dto.displayName ?? '',
    response: googleResponse(dto.responseStatus),
    isOptional: dto.optional === true,
  };
}

function remindersOf(reminders: ReadonlyArray<GoogleReminderDto>): ReminderLeads {
  // Email reminders are Google's to send; Orbit shows the pop-up ones.
  return reminderLeadsOf(
    reminders
      .filter((reminder: GoogleReminderDto): boolean => reminder.method !== 'email')
      .map((reminder: GoogleReminderDto): number => reminder.minutes),
  );
}

function attachmentsOf(attachments: ReadonlyArray<GoogleAttachmentDto>): ReadonlyArray<EventAttachment> | undefined {
  // Google attaches only links to Drive; each opens in the browser, which asks the user to sign in.
  const links: ReadonlyArray<EventAttachment> = attachments.flatMap(
    (attachment: GoogleAttachmentDto): ReadonlyArray<EventAttachment> => {
      const url: string = attachment.fileUrl ?? '';
      return /^https:\/\/\S+$/i.test(url)
        ? [
            {
              id: attachment.fileId ?? url,
              name: attachment.title ?? 'Attachment',
              contentType: attachment.mimeType ?? '',
              size: 0,
              url,
            },
          ]
        : [];
    },
  );
  return links.length === 0 ? undefined : links;
}

/**
 * Turns a Google event, fetched with repeating events expanded (`singleEvents=true`), into
 * Orbit's terms: each occurrence is its own event with the series' id beside it, as with Graph.
 * @param dto The event, as Google sent it.
 * @param calendar The zone and default reminders of its calendar.
 * @param fallbackTimeZone The zone to use when neither the event nor its calendar names one.
 * @returns Returns the event.
 */
export function mapGoogleEvent(
  dto: GoogleEventDto,
  calendar: GoogleCalendarContext,
  fallbackTimeZone: string,
): RemoteEvent {
  const attendees: ReadonlyArray<GoogleAttendeeDto> = dto.attendees ?? [];
  const self: GoogleAttendeeDto | undefined = attendees.find(
    (attendee: GoogleAttendeeDto): boolean => attendee.self === true,
  );
  const isOrganizer: boolean = dto.organizer?.self === true || self?.organizer === true;
  // Someone else's event on a calendar shared with the user is not an invitation; one with the
  // user among its guests is.
  const isInvitation: boolean = !isOrganizer && self !== undefined;
  // Google keeps notes as HTML: Orbit keeps their text, and the HTML too when it is formatted.
  const notes: string = plainTextOfHtml(dto.description ?? '').trim();
  const notesHtml: string | undefined = formattedNotesOf(dto.description);
  const location: string = dto.location ?? '';
  const zone: string | undefined =
    [dto.start?.timeZone, calendar.timeZone].find(
      (candidate: string | null | undefined): boolean => typeof candidate === 'string' && isTimeZone(candidate),
    ) ?? undefined;
  const endZone: string | undefined =
    typeof dto.end?.timeZone === 'string' && isTimeZone(dto.end.timeZone) ? dto.end.timeZone : undefined;
  const organizerEmail: string = dto.organizer?.email ?? '';
  const data: IcsEventData = {
    uid: dto.iCalUID ?? dto.id,
    title: dto.summary ?? '',
    location,
    notes,
    notesHtml,
    onlineMeetingUrl: googleJoinUrlOf(dto) ?? findMeetingLink(`${location}\n${notes}`) ?? '',
    isAllDay: typeof dto.start?.date === 'string',
    start: googleTimeOf(dto.start),
    end: googleTimeOf(dto.end),
    timeZone: zone ?? fallbackTimeZone,
    endTimeZone: endZone === undefined || endZone === (zone ?? fallbackTimeZone) ? undefined : endZone,
    exceptionDates: [],
    attendees: attendees.filter((attendee: GoogleAttendeeDto): boolean => attendee.resource !== true).map(attendeeOf),
    organizer:
      organizerEmail === ''
        ? undefined
        : { email: organizerEmail.toLowerCase(), name: dto.organizer?.displayName ?? '' },
    ...remindersOf(dto.reminders?.useDefault === false ? (dto.reminders.overrides ?? []) : calendar.defaultReminders),
    // Google keeps busy or free alone.
    showAs: dto.transparency === 'transparent' ? ShowAs.Free : dto.transparency === 'opaque' ? ShowAs.Busy : undefined,
    isPrivate: dto.visibility === 'private' || dto.visibility === 'confidential' ? true : undefined,
    color: calendarColorOfGoogle(dto.colorId),
    attachments: attachmentsOf(dto.attachments ?? []),
    sequence: dto.sequence ?? 0,
    isCancelled: dto.status === 'cancelled',
    myResponse: isInvitation ? googleResponse(self?.responseStatus) : ResponseStatus.None,
    isInvitation,
  };
  return {
    remoteId: dto.id,
    etag: dto.etag ?? undefined,
    seriesRemoteId: dto.recurringEventId ?? undefined,
    data,
    isSeriesInstance: typeof dto.recurringEventId === 'string',
  };
}
