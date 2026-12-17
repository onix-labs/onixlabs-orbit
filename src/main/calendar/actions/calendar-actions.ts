import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { eventDraftSchema } from '@shared/calendar/models/event-draft-schema';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import { Weekday } from '@shared/calendar/time/weekday';
import { ActionEffect } from '@shared/actions/action-effect';
import { OrbitPartName } from '@shared/actions/orbit-part-name';

import type { ActionRegistry } from '../../actions/action-registry';
import type { CalendarService } from '../calendar-service';
import type { ImportInvitationResult } from '../import-invitation-result';
import type { CalendarRecord } from '../storage/calendar-record';
import type { ActionEvent } from './action-event';
import type { AddEventInput } from './add-event-input';
import { addEventInputSchema } from './add-event-input-schema';
import type { BookMeetingInput } from './book-meeting-input';
import { bookMeetingInputSchema } from './book-meeting-input-schema';
import { CalendarActionError } from './calendar-action-error';
import type { DeleteEventInput } from './delete-event-input';
import { deleteEventInputSchema } from './delete-event-input-schema';
import type { FreeTimeInput } from './free-time-input';
import { freeTimeInputSchema } from './free-time-input-schema';
import type { FreeTimeOutput } from './free-time-output';
import type { ImportInvitationInput } from './import-invitation-input';
import { importInvitationInputSchema } from './import-invitation-input-schema';
import type { ImportInvitationOutput } from './import-invitation-output';
import type { ListEventsInput } from './list-events-input';
import { listEventsInputSchema } from './list-events-input-schema';
import type { ListEventsOutput } from './list-events-output';
import type { ReadEventInput } from './read-event-input';
import { readEventInputSchema } from './read-event-input-schema';
import type { ReadEventOutput } from './read-event-output';
import type { RespondInput } from './respond-input';
import { respondInputSchema } from './respond-input-schema';
import type { RespondOutput } from './respond-output';
import type { SavedEventOutput } from './saved-event-output';
import type { UpdateEventInput } from './update-event-input';
import { updateEventInputSchema } from './update-event-input-schema';

const maximumEvents: number = 200;
const day: number = 86_400_000;

function saved(event: CalendarEvent): SavedEventOutput {
  return { eventId: event.id, calendarId: event.calendarId, title: event.title, start: event.start, end: event.end };
}

/**
 * The calendar's actions, for any agent. Effects are honest: looking is Read; adding an event
 * only the user will see is Change; anything that invites, answers for or deletes is Book or
 * Delete, which always needs the user's approval.
 */
export class CalendarActions {
  public constructor(private readonly service: CalendarService) {}

  public register(registry: ActionRegistry): void {
    registry.register<ListEventsInput, ListEventsOutput>({
      name: 'calendar.list-events',
      part: OrbitPartName.Calendar,
      title: 'List events',
      description:
        "Lists the user's events (repeating ones expanded) between two times, across their calendars. Answers with each event's id, times, title, location, meeting link and whether it is an invitation awaiting an answer. Times are ISO 8601 in UTC; all-day events use dates.",
      effect: ActionEffect.Read,
      input: listEventsInputSchema,
      run: async (input: ListEventsInput): Promise<ListEventsOutput> => this.listEvents(input),
    });
    registry.register<ReadEventInput, ReadEventOutput>({
      name: 'calendar.read-event',
      part: OrbitPartName.Calendar,
      title: 'Read an event',
      description:
        "Reads one of the user's events in full: its title, times, time zone, location, meeting link, organiser, attendees and how they answered, and notes. For a repeating event, give occurrenceStart from list-events to read that date.",
      effect: ActionEffect.Read,
      input: readEventInputSchema,
      run: async (input: ReadEventInput): Promise<ReadEventOutput> => this.readEvent(input),
    });
    registry.register<FreeTimeInput, FreeTimeOutput>({
      name: 'calendar.find-free-time',
      part: OrbitPartName.Calendar,
      title: 'Find free time',
      description:
        "Finds free spans of at least the given length in the user's calendars, within their working hours by default. Use before suggesting a meeting time. Answers with up to 20 spans (ISO 8601, UTC) and the user's time zone.",
      effect: ActionEffect.Read,
      input: freeTimeInputSchema,
      run: async (input: FreeTimeInput): Promise<FreeTimeOutput> => this.findFreeTime(input),
    });
    registry.register<AddEventInput, SavedEventOutput>({
      name: 'calendar.add-event',
      part: OrbitPartName.Calendar,
      title: 'Add an event',
      description:
        "Adds an event that invites nobody (a reminder to self, a focus block, a trip) to one of the user's calendars. To invite anyone, use calendar.book-meeting instead. Answers with the new event's id.",
      effect: ActionEffect.Change,
      input: addEventInputSchema,
      run: async (input: AddEventInput): Promise<SavedEventOutput> => saved(await this.addEvent(input, [])),
    });
    registry.register<BookMeetingInput, SavedEventOutput>({
      name: 'calendar.book-meeting',
      part: OrbitPartName.Calendar,
      title: 'Book a meeting',
      description:
        "Creates a meeting on one of the user's Microsoft, Google or iCloud calendars and invites the attendees, whose servers send them invitations. Always confirm the time and attendees with the user first. Answers with the new event's id.",
      effect: ActionEffect.Book,
      input: bookMeetingInputSchema,
      run: async (input: BookMeetingInput): Promise<SavedEventOutput> => saved(await this.bookMeeting(input)),
    });
    registry.register<UpdateEventInput, SavedEventOutput>({
      name: 'calendar.update-event',
      part: OrbitPartName.Calendar,
      title: 'Change an event',
      description:
        "Changes the title, times, location, notes or reminder of one of the user's own events that invites nobody. Meetings with attendees and invitations are changed by the user in the calendar, because changing them tells other people.",
      effect: ActionEffect.Change,
      input: updateEventInputSchema,
      run: async (input: UpdateEventInput): Promise<SavedEventOutput> => saved(await this.updateEvent(input)),
    });
    registry.register<RespondInput, RespondOutput>({
      name: 'calendar.respond-to-invitation',
      part: OrbitPartName.Calendar,
      title: 'Answer an invitation',
      description:
        'Accepts, tentatively accepts or declines an invitation, telling its organiser. For an invitation that only exists in Orbit (imported from an email), answers with an iCalendar reply that mail must send to the organiser.',
      effect: ActionEffect.Book,
      input: respondInputSchema,
      run: async (input: RespondInput): Promise<RespondOutput> => {
        const result: RespondResult = await this.service.respond(input);
        return { myResponse: result.event.myResponse, replyIcs: result.replyIcs, replyTo: result.replyTo };
      },
    });
    registry.register<DeleteEventInput, SavedEventOutput>({
      name: 'calendar.delete-event',
      part: OrbitPartName.Calendar,
      title: 'Delete an event',
      description:
        'Deletes an event, a whole repeating series, or one occurrence of it (give occurrenceStart from list-events). Answers with what was deleted.',
      effect: ActionEffect.Delete,
      input: deleteEventInputSchema,
      run: async (input: DeleteEventInput): Promise<SavedEventOutput> => {
        const event: CalendarEvent = await this.service.getEvent(input.eventId);
        await this.service.deleteEvent({
          eventId: input.eventId,
          scope: input.occurrenceStart === undefined ? EditScope.Series : EditScope.Occurrence,
          occurrenceStart: input.occurrenceStart,
        });
        return saved(event);
      },
    });
    registry.register<ImportInvitationInput, ImportInvitationOutput>({
      name: 'calendar.import-invitation',
      part: OrbitPartName.Calendar,
      title: 'Add an invitation from an email',
      description:
        "Adds the invitation in an email's text/calendar attachment to Orbit's own calendar, unless one of the user's calendars already has it (Outlook and iCloud add invitations themselves), so the same meeting is never in the calendar twice. A cancellation removes it. Does not answer the invitation.",
      effect: ActionEffect.Change,
      input: importInvitationInputSchema,
      run: async (input: ImportInvitationInput): Promise<ImportInvitationOutput> => {
        const result: ImportInvitationResult = await this.service.importInvitation(input.ics);
        return {
          eventId: result.event?.id,
          title: result.event?.title ?? '',
          start: result.event?.start ?? '',
          isNew: result.isNew,
          isCancelled: result.isCancelled,
        };
      },
    });
  }

  private async listEvents(input: ListEventsInput): Promise<ListEventsOutput> {
    const start: number = Date.parse(input.start);
    const end: number = Date.parse(input.end);
    if (end <= start || end - start > 366 * day) {
      throw new CalendarActionError('The range must end after it starts, and span at most a year.');
    }
    const calendars: ReadonlyArray<CalendarSummary> = await this.service.listCalendars();
    const names: ReadonlyMap<CalendarId, string> = new Map<CalendarId, string>(
      calendars.map((calendar: CalendarSummary): [CalendarId, string] => [calendar.id, calendar.name]),
    );
    const occurrences: ReadonlyArray<CalendarOccurrence> = (
      await this.service.listOccurrences(start, end, input.calendarIds === undefined)
    ).filter(
      (occurrence: CalendarOccurrence): boolean =>
        input.calendarIds === undefined || input.calendarIds.includes(occurrence.calendarId),
    );
    return {
      timeZone: this.service.viewTimeZone(),
      isTruncated: occurrences.length > maximumEvents,
      events: occurrences.slice(0, maximumEvents).map((occurrence: CalendarOccurrence): ActionEvent => ({
        eventId: occurrence.eventId,
        calendarId: occurrence.calendarId,
        calendarName: names.get(occurrence.calendarId) ?? '',
        title: occurrence.title,
        start: occurrence.start,
        end: occurrence.end,
        isAllDay: occurrence.isAllDay,
        location: occurrence.location,
        onlineMeetingUrl: occurrence.onlineMeetingUrl,
        isRecurring: occurrence.isRecurring,
        occurrenceStart: occurrence.occurrenceStart,
        isInvitation: occurrence.isInvitation,
        myResponse: occurrence.myResponse,
        hasAttendees: occurrence.hasAttendees,
      })),
    };
  }

  private async readEvent(input: ReadEventInput): Promise<ReadEventOutput> {
    const event: CalendarEvent = await this.service.getEvent(input.eventId);
    const calendars: ReadonlyArray<CalendarSummary> = await this.service.listCalendars();
    const isRecurring: boolean = event.recurrence !== undefined || event.isSeriesInstance;
    const occurrenceStart: string | undefined = isRecurring ? input.occurrenceStart : undefined;
    return {
      eventId: event.id,
      calendarName:
        calendars.find((calendar: CalendarSummary): boolean => calendar.id === event.calendarId)?.name ?? '',
      title: event.title,
      start: occurrenceStart ?? event.start,
      end: occurrenceStart === undefined ? event.end : this.shifted(event, occurrenceStart),
      isAllDay: event.isAllDay,
      timeZone: event.timeZone,
      location: event.location,
      onlineMeetingUrl: event.onlineMeetingUrl,
      isRecurring,
      occurrenceStart,
      organizer: event.organizer,
      attendees: event.attendees,
      notes: event.notes,
      isInvitation: event.isInvitation,
      myResponse: event.myResponse,
    };
  }

  /** The end of one occurrence of a series: as long after its start as the series' first is. */
  private shifted(event: CalendarEvent, occurrenceStart: string): string {
    const end: Date = new Date(Date.parse(occurrenceStart) + Date.parse(event.end) - Date.parse(event.start));
    return event.isAllDay ? end.toISOString().slice(0, 10) : end.toISOString();
  }

  private async findFreeTime(input: FreeTimeInput): Promise<FreeTimeOutput> {
    const start: number = Date.parse(input.start);
    const end: number = Date.parse(input.end);
    if (end <= start || end - start > 60 * day) {
      throw new CalendarActionError('The range must end after it starts, and span at most 60 days.');
    }
    return {
      timeZone: this.service.viewTimeZone(),
      slots: await this.service.findFreeTime({
        start: input.start,
        end: input.end,
        durationMinutes: input.durationMinutes,
        workingHoursOnly: input.workingHoursOnly,
      }),
    };
  }

  private async addEvent(input: AddEventInput, attendees: BookMeetingInput['attendees']): Promise<CalendarEvent> {
    const calendarId: CalendarId = input.calendarId ?? (await this.service.defaultCalendarId());
    const draft: EventDraft = eventDraftSchema.parse({
      calendarId,
      title: input.title,
      location: input.location ?? '',
      notes: input.notes ?? '',
      onlineMeetingUrl: input.onlineMeetingUrl ?? '',
      isAllDay: /^\d{4}-\d{2}-\d{2}$/.test(input.start),
      start: this.normalized(input.start),
      end: this.normalized(input.end),
      timeZone: input.timeZone ?? this.service.viewTimeZone(),
      recurrence: input.repeat === undefined ? undefined : this.ruleOf(input.repeat),
      attendees,
      reminderMinutes: input.reminderMinutes ?? this.service.settings().defaultReminderMinutes,
    });
    return this.service.saveEvent({ scope: EditScope.Series, draft });
  }

  private async bookMeeting(input: BookMeetingInput): Promise<CalendarEvent> {
    let calendarId: CalendarId | undefined = input.calendarId;
    if (calendarId === undefined) {
      const fallback: CalendarId = await this.service.defaultCalendarId();
      calendarId = fallback;
    }
    const calendar: CalendarRecord = await this.service.calendarRecord(calendarId);
    if (
      calendar.source !== CalendarSourceKind.Microsoft &&
      calendar.source !== CalendarSourceKind.Google &&
      calendar.source !== CalendarSourceKind.ICloud
    ) {
      throw new CalendarActionError(
        "Meetings with attendees go on a Microsoft, Google or iCloud calendar, whose server sends the invitations. Orbit's own calendars cannot invite anyone.",
      );
    }
    return this.addEvent({ ...input, calendarId }, input.attendees);
  }

  private async updateEvent(input: UpdateEventInput): Promise<CalendarEvent> {
    const event: CalendarEvent = await this.service.getEvent(input.eventId);
    if (event.isInvitation || event.attendees.length > 0) {
      throw new CalendarActionError(
        'This is a meeting with other people; changing it tells them, so the user changes it in the calendar.',
      );
    }
    const draft: EventDraft = eventDraftSchema.parse({
      calendarId: event.calendarId,
      title: input.title ?? event.title,
      location: input.location ?? event.location,
      notes: input.notes ?? event.notes,
      // Notes an agent rewrites are text; the formatting goes with the old ones.
      notesHtml: input.notes === undefined ? event.notesHtml : undefined,
      onlineMeetingUrl: event.onlineMeetingUrl,
      isAllDay: event.isAllDay,
      start: input.start === undefined ? event.start : this.normalized(input.start),
      end: input.end === undefined ? event.end : this.normalized(input.end),
      timeZone: event.timeZone,
      endTimeZone: event.endTimeZone,
      recurrence: event.recurrence,
      attendees: [],
      reminderMinutes: input.reminderMinutes ?? event.reminderMinutes,
      // An agent sets one reminder; the user's others stay unless it changed that one.
      moreReminderMinutes: input.reminderMinutes === undefined ? event.moreReminderMinutes : undefined,
      showAs: event.showAs,
      isPrivate: event.isPrivate,
      categories: event.categories,
      color: event.color,
    });
    return this.service.saveEvent({
      eventId: event.id,
      scope: input.occurrenceStart === undefined ? EditScope.Series : EditScope.Occurrence,
      occurrenceStart: input.occurrenceStart,
      draft,
    });
  }

  private normalized(time: string): string {
    return /^\d{4}-\d{2}-\d{2}$/.test(time) ? time : new Date(time).toISOString();
  }

  private ruleOf(repeat: NonNullable<AddEventInput['repeat']>): RecurrenceRule {
    return {
      frequency: repeat.frequency,
      interval: repeat.interval,
      count: repeat.count,
      until: repeat.until === undefined ? undefined : this.normalized(repeat.until),
      byDay: [],
      byMonthDay: [],
      byMonth: [],
      bySetPosition: [],
      weekStart: Weekday.Monday,
    };
  }
}
