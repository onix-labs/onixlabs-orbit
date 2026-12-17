import type { Account } from '@shared/accounts/account';
import type { EventAttachmentChanges } from '@shared/calendar/files/event-attachment-changes';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { AttendeeDraft } from '@shared/calendar/models/attendee-draft';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { UnsentChangeKind } from '@shared/calendar/models/unsent-change-kind';
import { UnsentResolution } from '@shared/calendar/models/unsent-resolution';
import { responseStatusOfInvitation } from '@shared/calendar/models/response-status-of-invitation';
import { expandEvents } from '@shared/calendar/recurrence/expand-events';
import { sameRecurrenceRule } from '@shared/calendar/recurrence/same-recurrence-rule';
import { shiftWithSeries } from '@shared/calendar/recurrence/shift-with-series';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import type { ExpandedOccurrence } from '@shared/calendar/recurrence/expanded-occurrence';
import { eventTimeRange } from '@shared/calendar/recurrence/event-time-range';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import type { IcsEventWrite } from '@shared/calendar/ical/ics-event-write';
import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';
import { writeInvitationReply } from '@shared/calendar/ical/write-invitation-reply';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { FreeSlot } from '@shared/calendar/requests/free-slot';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import type { UpdateCalendarRequest } from '@shared/calendar/requests/update-calendar-request';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';

import type { CalendarAccounts } from './calendar-accounts';
import type { CalendarServiceDependencies } from './calendar-service-dependencies';
import type { BusyInterval } from './free-time/busy-interval';
import { findFreeSlots } from './free-time/find-free-slots';
import type { FindFreeTimeRequest } from './find-free-time-request';
import type { ImportInvitationResult } from './import-invitation-result';
import { changedFieldsOf } from './mapping/changed-fields-of';
import { toIcsEventData } from './mapping/to-ics-event-data';
import { toOccurrence } from './mapping/to-occurrence';
import { CalendarReadOnlyError } from './providers/subscription/calendar-read-only-error';
import { buildEventSearchQuery } from './search/build-event-search-query';
import { nearestOccurrence } from './search/nearest-occurrence';
import type { SearchHit } from './search/search-hit';
import type { CalendarRecord } from './storage/calendar-record';
import { CalendarStoreError } from './storage/calendar-store-error';
import type { EventRecord } from './storage/event-record';
import { EventField } from './storage/event-field';
import { OutboxOperation } from './storage/outbox-operation';
import type { OutboxPayload } from './storage/outbox-payload';
import type { RepeatChange } from './storage/repeat-change';
import { endedBefore } from './series/ended-before';
import { occurrencesBefore } from './series/occurrences-before';
import { onceRule } from './series/once-rule';
import type { UnsentRecord } from './storage/unsent-record';
import { unsentSummary } from './storage/unsent-summary';
import { unsentVersionOf } from './storage/unsent-version-of';
import { SyncState } from './storage/sync-state';

const colorCycle: ReadonlyArray<CalendarColor> = Object.values(CalendarColor);
/**
 * How many matching events a search places on their dates, nearest first, of those that may have
 * an occurrence to come and of those that have ended: enough for each list, with room for series
 * whose next date is further off than their place in the queue suggests.
 */
const searchCandidates: number = 250;
/** How many a search shows of those to come, and of those that have been. */
const searchResults: number = 100;

function isRemote(calendar: CalendarRecord): boolean {
  return (
    calendar.source === CalendarSourceKind.Microsoft ||
    calendar.source === CalendarSourceKind.Google ||
    calendar.source === CalendarSourceKind.ICloud ||
    calendar.source === CalendarSourceKind.CalDav
  );
}

function sameStart(left: string | undefined, right: string | undefined): boolean {
  if (left === undefined || right === undefined) {
    return false;
  }
  const leftInstant: number | undefined = parseInstant(left);
  const rightInstant: number | undefined = parseInstant(right);
  return leftInstant !== undefined && rightInstant !== undefined ? leftInstant === rightInstant : left === right;
}

/**
 * The calendar's operations, used by its message handlers and its actions alike. Changes apply to
 * Orbit's copy at once; changes to account calendars are queued and sent by the sync, so the
 * calendar keeps working offline.
 */
export class CalendarService {
  private readonly deps: CalendarServiceDependencies;

  public constructor(dependencies: CalendarServiceDependencies) {
    this.deps = dependencies;
  }

  public get accounts(): CalendarAccounts {
    return this.deps.accounts;
  }

  /** The zone the user sees the calendar in: their setting, or the computer's. */
  public viewTimeZone(): string {
    const zone: string = this.deps.settings.settings.timeZone;
    return zone === '' ? systemTimeZone() : zone;
  }

  public settings(): CalendarSettings {
    return this.deps.settings.settings;
  }

  public async updateSettings(settings: CalendarSettings): Promise<CalendarSettings> {
    if (settings.defaultCalendarId !== undefined) {
      const calendar: CalendarRecord = await this.calendar(settings.defaultCalendarId);
      this.writable(calendar);
    }
    const saved: CalendarSettings = await this.deps.settings.save(settings);
    this.deps.changed('settings');
    return saved;
  }

  /** Makes sure Orbit's own calendar exists, so there is always somewhere to put an event. */
  public async ensureLocalCalendar(): Promise<CalendarRecord> {
    const calendars: ReadonlyArray<CalendarRecord> = await this.deps.calendars.list();
    const local: CalendarRecord | undefined = calendars.find(
      (calendar: CalendarRecord): boolean => calendar.source === CalendarSourceKind.Local,
    );
    if (local !== undefined) {
      return local;
    }
    const created: CalendarRecord = {
      id: this.deps.ids.calendarId(),
      source: CalendarSourceKind.Local,
      name: 'Orbit',
      color: CalendarColor.Blue,
      isVisible: true,
      isReadOnly: false,
      sortOrder: 0,
    };
    await this.deps.calendars.save(created);
    return created;
  }

  public async listCalendars(): Promise<ReadonlyArray<CalendarSummary>> {
    const records: ReadonlyArray<CalendarRecord> = await this.deps.calendars.list();
    const accounts: ReadonlyArray<Account> = await this.deps.accounts.list();
    return records.map((record: CalendarRecord): CalendarSummary => {
      let accountLabel: string = '';
      if (record.source === CalendarSourceKind.Subscribed) {
        accountLabel = record.remoteId === undefined ? '' : new URL(record.remoteId).host;
      } else if (record.accountId !== undefined) {
        accountLabel = accounts.find((account: Account): boolean => account.id === record.accountId)?.email ?? '';
      }
      return {
        id: record.id,
        name: record.name,
        color: record.color,
        source: record.source,
        accountId: record.accountId,
        accountLabel,
        isVisible: record.isVisible,
        isReadOnly: record.isReadOnly || record.source === CalendarSourceKind.Subscribed,
        lastSyncedAt: record.lastSyncedAt,
        syncError: record.syncError,
      };
    });
  }

  /**
   * Every occurrence in a range, on every calendar (the window hides the hidden ones itself, so
   * showing a calendar again is instant).
   * @param start The range's start, in milliseconds since the epoch.
   * @param end The range's end.
   * @param onlyVisible Whether to leave out hidden calendars.
   * @returns Returns the occurrences, earliest first.
   */
  public async listOccurrences(
    start: number,
    end: number,
    onlyVisible: boolean = false,
  ): Promise<ReadonlyArray<CalendarOccurrence>> {
    const calendars: ReadonlyArray<CalendarRecord> = (await this.deps.calendars.list()).filter(
      (calendar: CalendarRecord): boolean => !onlyVisible || calendar.isVisible,
    );
    const colors: ReadonlyMap<CalendarId, CalendarColor> = new Map<CalendarId, CalendarColor>(
      calendars.map((calendar: CalendarRecord): [CalendarId, CalendarColor] => [calendar.id, calendar.color]),
    );
    const events: ReadonlyArray<CalendarEvent> = await this.deps.events.inRange(
      calendars.map((calendar: CalendarRecord): CalendarId => calendar.id),
      start,
      end,
    );
    const unsaved: ReadonlySet<CalendarEventId> = await this.deps.unsent.failedEventIds();
    return expandEvents(events, start, end, this.viewTimeZone()).map(
      (occurrence: ExpandedOccurrence): CalendarOccurrence => {
        const shown: CalendarOccurrence = toOccurrence(
          occurrence,
          colors.get(occurrence.event.calendarId) ?? CalendarColor.Blue,
        );
        return unsaved.has(shown.eventId) ? { ...shown, isUnsaved: true } : shown;
      },
    );
  }

  /**
   * The events whose title, location, notes or people contain every word typed, in the calendars
   * that are switched on: each once (a repeating one at its next occurrence, or its last when it
   * has ended), those to come apart from those that have been, both nearest to now first.
   * @param text What the user typed.
   * @param now The moment, in milliseconds since the epoch.
   * @returns Returns what was found.
   */
  public async searchEvents(text: string, now: number): Promise<SearchEventsResult> {
    const query: string | undefined = buildEventSearchQuery(text);
    if (query === undefined) {
      return { upcoming: [], past: [] };
    }
    const calendars: ReadonlyArray<CalendarRecord> = (await this.deps.calendars.list()).filter(
      (calendar: CalendarRecord): boolean => calendar.isVisible,
    );
    const colors: ReadonlyMap<CalendarId, CalendarColor> = new Map<CalendarId, CalendarColor>(
      calendars.map((calendar: CalendarRecord): [CalendarId, CalendarColor] => [calendar.id, calendar.color]),
    );
    const [matches, unsaved] = await Promise.all([
      this.deps.events.search(
        calendars.map((calendar: CalendarRecord): CalendarId => calendar.id),
        query,
        now,
        searchCandidates,
      ),
      this.deps.unsent.failedEventIds(),
    ]);
    const zone: string = this.viewTimeZone();
    const upcoming: Array<SearchHit> = [];
    const past: Array<SearchHit> = [];
    for (const match of matches) {
      const occurrence: ExpandedOccurrence | undefined = nearestOccurrence(match, now, zone);
      if (occurrence === undefined) {
        continue;
      }
      const shown: CalendarOccurrence = toOccurrence(
        occurrence,
        colors.get(occurrence.event.calendarId) ?? CalendarColor.Blue,
      );
      const hit: SearchHit = {
        occurrence: unsaved.has(shown.eventId) ? { ...shown, isUnsaved: true } : shown,
        start: eventTimeRange(shown.start, zone),
      };
      (eventTimeRange(shown.end, zone) > now ? upcoming : past).push(hit);
    }
    upcoming.sort((left: SearchHit, right: SearchHit): number => left.start - right.start);
    past.sort((left: SearchHit, right: SearchHit): number => right.start - left.start);
    return {
      upcoming: upcoming.slice(0, searchResults).map((hit: SearchHit): CalendarOccurrence => hit.occurrence),
      past: past.slice(0, searchResults).map((hit: SearchHit): CalendarOccurrence => hit.occurrence),
    };
  }

  /** The invitations still waiting for an answer, from now on. */
  public async pendingInvitations(now: number): Promise<ReadonlyArray<CalendarOccurrence>> {
    const occurrences: ReadonlyArray<CalendarOccurrence> = await this.listOccurrences(now, now + 180 * 86_400_000);
    const seen: Set<string> = new Set<string>();
    return occurrences.filter((occurrence: CalendarOccurrence): boolean => {
      if (
        !occurrence.isInvitation ||
        occurrence.myResponse !== ResponseStatus.NeedsAction ||
        seen.has(occurrence.uid)
      ) {
        return false;
      }
      seen.add(occurrence.uid);
      return true;
    });
  }

  public async getEvent(id: CalendarEventId): Promise<CalendarEvent> {
    return (await this.record(id)).event;
  }

  /**
   * Creates or changes an event, then queues the files added to it or removed from it in the event
   * window, so they are sent after the event (a new one is on the account by then).
   */
  public async saveEvent(request: SaveEventRequest): Promise<CalendarEvent> {
    const calendar: CalendarRecord = await this.calendar(request.draft.calendarId);
    this.writable(calendar);
    const changes: EventAttachmentChanges | undefined = request.attachments;
    if (changes === undefined || (changes.add.length === 0 && changes.remove.length === 0)) {
      return this.saveEventOnly(calendar, request);
    }
    await this.checkFileChanges(calendar, request);
    const files: ReadonlyArray<StagedEventFile> = this.deps.files.claim(changes.add);
    const saved: CalendarEvent = await this.saveEventOnly(calendar, request);
    const scope: EditScope = request.eventId === undefined ? EditScope.Series : request.scope;
    for (const attachment of changes.remove) {
      await this.deps.outbox.add(calendar.id, saved.id, OutboxOperation.RemoveAttachment, {
        scope,
        removal: { id: attachment.id, name: attachment.name, size: attachment.size },
      });
    }
    for (const file of files) {
      await this.deps.outbox.add(calendar.id, saved.id, OutboxOperation.AddAttachment, { scope, file });
    }
    this.deps.requestSync();
    return saved;
  }

  /**
   * Files go only on Outlook events Orbit may change, and on an occurrence of a series only with
   * "all events": Outlook keeps a series' files on the series.
   */
  private async checkFileChanges(calendar: CalendarRecord, request: SaveEventRequest): Promise<void> {
    if (calendar.source !== CalendarSourceKind.Microsoft) {
      throw new CalendarStoreError('Only Outlook events take files from Orbit.');
    }
    if (request.eventId === undefined) {
      return;
    }
    const existing: EventRecord = await this.record(request.eventId);
    if (existing.event.isInvitation) {
      throw new CalendarStoreError('Only the organiser can change an invitation’s files.');
    }
    if (existing.event.calendarId !== calendar.id) {
      throw new CalendarStoreError('Move the event first, then change its files.');
    }
    if (existing.event.isSeriesInstance && request.scope !== EditScope.Series) {
      throw new CalendarStoreError('In Outlook, files go on the whole series. Choose All events to change them.');
    }
  }

  private async saveEventOnly(calendar: CalendarRecord, request: SaveEventRequest): Promise<CalendarEvent> {
    if (request.eventId === undefined) {
      return this.create(calendar, request.draft, this.deps.ids.uid(), [], request.notifyAttendees);
    }
    const existing: EventRecord = await this.record(request.eventId);
    if (request.scope === EditScope.Following && !existing.event.isInvitation) {
      return this.splitSeries(existing, calendar, request);
    }
    if (existing.event.isInvitation) {
      // Someone else's meeting: only the user's own reminder can change. The server keeps it as
      // the user's (Graph per attendee, CalDAV in the user's copy), so it is sent like any change.
      const event: CalendarEvent = {
        ...existing.event,
        reminderMinutes: request.draft.reminderMinutes,
        moreReminderMinutes: request.draft.moreReminderMinutes,
        updatedAt: this.now(),
      };
      await this.store(calendar, { ...existing, event }, OutboxOperation.Update, {
        scope: EditScope.Occurrence,
        fields: [EventField.Reminder],
      });
      return event;
    }
    if (existing.event.calendarId !== calendar.id) {
      return this.move(existing, calendar, request);
    }
    const isSeries: boolean = existing.event.recurrence !== undefined;
    if (request.scope === EditScope.Occurrence && isSeries && !existing.event.isSeriesInstance) {
      return this.overrideOccurrence(existing, calendar, request);
    }
    const repeat: RepeatChange | undefined = this.repeatChangeOf(existing.event, request);
    const event: CalendarEvent = {
      ...existing.event,
      ...this.fieldsOf(request.draft, existing.event.attendees),
      organizer: await this.organizerOf(calendar, request.draft, existing.event.organizer),
      // An occurrence a provider expanded never carries a rule: Orbit would expand it again.
      recurrence: repeat === undefined || existing.event.isSeriesInstance ? existing.event.recurrence : repeat.rule,
      updatedAt: this.now(),
    };
    const moved: CalendarEvent = await this.moveExceptions(calendar, existing.event, event);
    await this.store(calendar, { ...existing, event: moved }, OutboxOperation.Update, {
      scope: request.scope,
      originalStart: existing.event.start,
      repeat,
      fields: changedFieldsOf(existing.event, moved),
      addVideoCall: request.draft.addVideoCall === true && moved.onlineMeetingUrl === '' ? true : undefined,
      notifyAttendees: request.notifyAttendees,
    });
    return moved;
  }

  public async deleteEvent(request: DeleteEventRequest): Promise<void> {
    const existing: EventRecord = await this.record(request.eventId);
    const calendar: CalendarRecord = await this.calendar(existing.event.calendarId);
    this.writable(calendar);
    if (request.scope === EditScope.Following) {
      await this.endSeriesBefore(existing, calendar, request.occurrenceStart ?? existing.event.recurrenceId);
      return;
    }
    const { event } = existing;
    const series: ReadonlyArray<EventRecord> = await this.deps.events.series(calendar.id, event.uid);
    const master: EventRecord | undefined = series.find(
      (record: EventRecord): boolean =>
        record.event.recurrence !== undefined && record.event.recurrenceId === undefined,
    );
    const occurrenceStart: string | undefined = request.occurrenceStart ?? event.recurrenceId;
    if (
      request.scope === EditScope.Occurrence &&
      master !== undefined &&
      !event.isSeriesInstance &&
      occurrenceStart !== undefined
    ) {
      // One date of a series Orbit expands: remove its changed copy and leave it out of the series.
      const override: EventRecord | undefined = series.find((record: EventRecord): boolean =>
        sameStart(record.event.recurrenceId, occurrenceStart),
      );
      const updatedMaster: CalendarEvent = {
        ...master.event,
        exceptionDates: [...master.event.exceptionDates, occurrenceStart],
        updatedAt: this.now(),
      };
      if (override !== undefined) {
        await this.deps.events.delete(override.event.id);
      }
      await this.store(calendar, { ...master, event: updatedMaster }, OutboxOperation.Update, {
        scope: EditScope.Series,
      });
      return;
    }
    const removed: ReadonlyArray<EventRecord> =
      event.isSeriesInstance && request.scope === EditScope.Series
        ? (await this.deps.events.inCalendar(calendar.id)).filter(
            (record: EventRecord): boolean =>
              record.seriesRemoteId !== undefined && record.seriesRemoteId === existing.seriesRemoteId,
          )
        : event.isSeriesInstance
          ? [existing]
          : series;
    await this.deps.events.saveAll(
      [],
      removed.map((record: EventRecord): CalendarEventId => record.event.id),
    );
    if (isRemote(calendar)) {
      const target: EventRecord = event.isSeriesInstance ? existing : (master ?? existing);
      await this.deps.outbox.add(calendar.id, target.event.id, OutboxOperation.Delete, {
        remoteId: target.remoteId,
        etag: target.etag,
        seriesRemoteId: existing.seriesRemoteId,
        uid: event.uid,
        scope: event.isSeriesInstance ? request.scope : EditScope.Series,
        notifyAttendees: request.notifyAttendees,
      });
      this.deps.requestSync();
    }
    this.deps.changed('event');
  }

  public async respond(request: RespondRequest): Promise<RespondResult> {
    const existing: EventRecord = await this.record(request.eventId);
    if (!existing.event.isInvitation) {
      throw new CalendarStoreError('Only an invitation can be answered.');
    }
    const calendar: CalendarRecord = await this.calendar(existing.event.calendarId);
    const own: ReadonlySet<string> = new Set<string>(await this.deps.accounts.ownEmails());
    const status: ResponseStatus = responseStatusOfInvitation(request.response);
    const series: ReadonlyArray<EventRecord> = existing.event.isSeriesInstance
      ? [existing]
      : await this.deps.events.series(calendar.id, existing.event.uid);
    const answered: ReadonlyArray<EventRecord> = series.map((record: EventRecord): EventRecord => ({
      ...record,
      syncState: isRemote(calendar) ? SyncState.Pending : record.syncState,
      event: {
        ...record.event,
        myResponse: status,
        attendees: record.event.attendees.map((attendee: CalendarAttendee): CalendarAttendee =>
          own.has(attendee.email) ? { ...attendee, response: status } : attendee,
        ),
        updatedAt: this.now(),
      },
    }));
    await this.deps.events.saveAll(answered);
    const event: CalendarEvent =
      answered.find((record: EventRecord): boolean => record.event.id === existing.event.id)?.event ?? existing.event;
    this.deps.changed('event');
    if (isRemote(calendar)) {
      await this.deps.outbox.add(calendar.id, existing.event.id, OutboxOperation.Respond, {
        response: request.response,
        comment: request.comment,
        proposedStart: request.proposedStart,
        proposedEnd: request.proposedEnd,
      });
      this.deps.requestSync();
      return { event };
    }
    // Kept only in Orbit: the organiser hears nothing unless mail sends this reply.
    const me: CalendarAttendee | undefined =
      existing.event.attendees.find((attendee: CalendarAttendee): boolean => own.has(attendee.email)) ??
      existing.event.attendees.find(
        (attendee: CalendarAttendee): boolean => attendee.response === ResponseStatus.NeedsAction,
      );
    if (me === undefined || existing.event.organizer === undefined) {
      return { event };
    }
    return {
      event,
      replyIcs: writeInvitationReply(toIcsEventData(existing.event, 0), me, status, this.deps.clock.now()),
      replyTo: existing.event.organizer.email,
    };
  }

  /** The changes that did not reach the user's accounts, with both versions after a clash. */
  public async listUnsent(): Promise<ReadonlyArray<UnsentChange>> {
    const calendars: ReadonlyArray<CalendarRecord> = await this.deps.calendars.list();
    const changes: Array<UnsentChange> = [];
    for (const record of await this.deps.unsent.list()) {
      const current: EventRecord | undefined = await this.deps.events.get(record.eventId);
      const title: string = record.event?.title ?? current?.event.title ?? '';
      changes.push({
        id: record.id,
        kind: record.kind,
        calendarId: record.calendarId,
        calendarName:
          calendars.find((calendar: CalendarRecord): boolean => calendar.id === record.calendarId)?.name ?? '',
        eventId: record.eventId,
        summary: unsentSummary(record.operation, title),
        message: record.message,
        mine: record.event === undefined ? undefined : unsentVersionOf(record.event),
        theirs:
          record.kind === UnsentChangeKind.Conflict && current !== undefined
            ? unsentVersionOf(current.event)
            : undefined,
        createdAt: record.createdAt,
      });
    }
    return changes;
  }

  /**
   * Settles a change that did not reach the account. Trying again queues it as it was. Discarding
   * shows the account's version: a new event goes, and the calendar is fetched whole on the next
   * sync. After a clash, keeping the user's version sends it over the account's.
   */
  public async resolveUnsent(request: ResolveUnsentRequest): Promise<void> {
    const record: UnsentRecord | undefined = await this.deps.unsent.get(request.id);
    if (record === undefined) {
      throw new CalendarStoreError('That change has already been settled.');
    }
    const current: EventRecord | undefined = await this.deps.events.get(record.eventId);
    switch (request.resolution) {
      case UnsentResolution.Retry:
        if (current !== undefined || record.operation === OutboxOperation.Delete) {
          await this.deps.outbox.add(record.calendarId, record.eventId, record.operation, record.payload);
        }
        break;
      case UnsentResolution.Discard:
        await this.discardUnsent(record, current);
        break;
      case UnsentResolution.KeepMine:
        await this.keepMine(record, current);
        break;
      case UnsentResolution.KeepTheirs:
        break;
    }
    await this.deps.unsent.remove(record.id);
    this.deps.requestSync();
    this.deps.changed('unsent');
  }

  public async createCalendar(name: string, color: CalendarColor): Promise<CalendarSummary> {
    const calendars: ReadonlyArray<CalendarRecord> = await this.deps.calendars.list();
    const record: CalendarRecord = {
      id: this.deps.ids.calendarId(),
      source: CalendarSourceKind.Local,
      name,
      color,
      isVisible: true,
      isReadOnly: false,
      sortOrder: calendars.length,
    };
    await this.deps.calendars.save(record);
    this.deps.changed('calendars');
    return this.summary(record.id);
  }

  public async updateCalendar(request: UpdateCalendarRequest): Promise<CalendarSummary> {
    const calendar: CalendarRecord = await this.calendar(request.calendarId);
    await this.deps.calendars.save({
      ...calendar,
      name: request.name ?? calendar.name,
      color: request.color ?? calendar.color,
      isVisible: request.isVisible ?? calendar.isVisible,
    });
    this.deps.changed('calendars');
    return this.summary(calendar.id);
  }

  /** Removes one of Orbit's own calendars or a subscription. An account's calendars are hidden instead. */
  public async deleteCalendar(calendarId: CalendarId): Promise<void> {
    const calendar: CalendarRecord = await this.calendar(calendarId);
    if (isRemote(calendar)) {
      throw new CalendarReadOnlyError('An account calendar can be hidden, but is removed in its own account.');
    }
    const locals: ReadonlyArray<CalendarRecord> = (await this.deps.calendars.list()).filter(
      (record: CalendarRecord): boolean => record.source === CalendarSourceKind.Local,
    );
    if (calendar.source === CalendarSourceKind.Local && locals.length <= 1) {
      throw new CalendarStoreError('Orbit keeps at least one calendar of its own.');
    }
    await this.deps.calendars.delete(calendarId);
    if (this.deps.settings.settings.defaultCalendarId === calendarId) {
      await this.deps.settings.save({ ...this.deps.settings.settings, defaultCalendarId: undefined });
    }
    this.deps.changed('calendars');
  }

  /**
   * Adds a subscription. The sync fetches it; the caller usually asks for that at once.
   * @param url The normalised https address.
   * @param name The name to show.
   * @param color The colour.
   * @returns Returns the new calendar.
   */
  public async addSubscription(url: string, name: string, color: CalendarColor): Promise<CalendarRecord> {
    const existing: CalendarRecord | undefined = (await this.deps.calendars.list()).find(
      (calendar: CalendarRecord): boolean =>
        calendar.source === CalendarSourceKind.Subscribed && calendar.remoteId === url,
    );
    if (existing !== undefined) {
      return existing;
    }
    const record: CalendarRecord = {
      id: this.deps.ids.calendarId(),
      source: CalendarSourceKind.Subscribed,
      remoteId: url,
      name: name === '' ? new URL(url).host : name,
      color,
      isVisible: true,
      isReadOnly: true,
      sortOrder: (await this.deps.calendars.list()).length,
    };
    await this.deps.calendars.save(record);
    this.deps.changed('calendars');
    return record;
  }

  public async importIcs(calendarId: CalendarId, text: string): Promise<ImportResult> {
    const calendar: CalendarRecord = await this.calendar(calendarId);
    this.writable(calendar);
    const read: IcsReadResult = readIcsEvents(text, {
      fallbackTimeZone: this.viewTimeZone(),
      ownEmails: await this.deps.accounts.ownEmails(),
    });
    const existing: ReadonlyArray<EventRecord> = await this.deps.events.inCalendar(calendarId);
    let added: number = 0;
    let updated: number = 0;
    let skipped: number = 0;
    const records: Array<EventRecord> = [];
    const repeats: Map<CalendarEventId, RepeatChange> = new Map<CalendarEventId, RepeatChange>();
    for (const data of read.events) {
      if (data.isCancelled) {
        skipped++;
        continue;
      }
      const match: EventRecord | undefined = existing.find(
        (record: EventRecord): boolean =>
          record.event.uid === data.uid && (record.event.recurrenceId ?? '') === (data.recurrenceId ?? ''),
      );
      const imported: CalendarEvent = this.eventFromIcs(data, calendar, match?.event.id ?? this.deps.ids.eventId());
      // Writing attendees to an account calendar would have its server invite everyone in the file
      // again, so an import there keeps the events and drops the guest list.
      const event: CalendarEvent = isRemote(calendar)
        ? { ...imported, attendees: [], organizer: undefined, isInvitation: false, myResponse: ResponseStatus.None }
        : imported;
      if (match !== undefined && !sameRecurrenceRule(match.event.recurrence, event.recurrence)) {
        repeats.set(event.id, { rule: event.recurrence });
      }
      records.push({
        ...(match ?? {}),
        event,
        syncState: isRemote(calendar) ? SyncState.Pending : SyncState.Synced,
      });
      if (match === undefined) {
        added++;
      } else {
        updated++;
      }
    }
    await this.deps.events.saveAll(records);
    if (isRemote(calendar)) {
      for (const record of records.filter((item: EventRecord): boolean => item.event.recurrenceId === undefined)) {
        await this.deps.outbox.add(
          calendarId,
          record.event.id,
          record.remoteId === undefined ? OutboxOperation.Create : OutboxOperation.Update,
          { scope: EditScope.Series, repeat: repeats.get(record.event.id) },
        );
      }
      this.deps.requestSync();
    }
    this.deps.changed('import');
    return { added, updated, skipped };
  }

  public async exportIcs(calendarId: CalendarId): Promise<ExportResult> {
    const calendar: CalendarRecord = await this.calendar(calendarId);
    const records: ReadonlyArray<EventRecord> = await this.deps.events.inCalendar(calendarId);
    const text: string = writeIcsCalendar(
      records.map((record: EventRecord): IcsEventWrite => ({ event: toIcsEventData(record.event, 0) })),
      { now: this.deps.clock.now(), method: 'PUBLISH', calendarName: calendar.name },
    );
    const safeName: string = calendar.name.replace(/[^A-Za-z0-9 _-]+/g, '').trim() || 'Calendar';
    return { fileName: `${safeName}.ics`, text };
  }

  /**
   * Takes an invitation that arrived in an email. An invitation a calendar already has (Outlook and
   * iCloud add them themselves) is left as it is, so the same meeting is never in Orbit twice.
   * @param text The .ics attachment.
   * @returns Returns what was done.
   */
  public async importInvitation(text: string): Promise<ImportInvitationResult> {
    const read: IcsReadResult = readIcsEvents(text, {
      fallbackTimeZone: this.viewTimeZone(),
      ownEmails: await this.deps.accounts.ownEmails(),
    });
    const data: IcsEventData | undefined =
      read.events.find((event: IcsEventData): boolean => event.recurrenceId === undefined) ?? read.events[0];
    if (data === undefined) {
      throw new CalendarStoreError('The file has no event in it.');
    }
    const known: ReadonlyArray<EventRecord> = await this.deps.events.findByUid(data.uid);
    if (read.method === 'CANCEL') {
      const localCopies: Array<EventRecord> = [];
      for (const record of known) {
        const calendar: CalendarRecord | undefined = await this.deps.calendars.get(record.event.calendarId);
        if (calendar?.source === CalendarSourceKind.Local) {
          localCopies.push(record);
        }
      }
      await this.deps.events.saveAll(
        [],
        localCopies.map((record: EventRecord): CalendarEventId => record.event.id),
      );
      this.deps.changed('invitation');
      return { isNew: false, isCancelled: localCopies.length > 0 };
    }
    await this.deps.notices.markInvitationSeen(data.uid);
    const first: EventRecord | undefined = known[0];
    if (first !== undefined) {
      return { event: first.event, isNew: false, isCancelled: false };
    }
    const calendar: CalendarRecord = await this.invitationCalendar();
    const records: ReadonlyArray<EventRecord> = read.events
      .filter((event: IcsEventData): boolean => event.uid === data.uid && !event.isCancelled)
      .map((event: IcsEventData): EventRecord => ({
        event: this.eventFromIcs(
          { ...event, isInvitation: event.organizer !== undefined || event.isInvitation },
          calendar,
          this.deps.ids.eventId(),
        ),
        syncState: SyncState.Synced,
      }));
    await this.deps.events.saveAll(records);
    this.deps.changed('invitation');
    return { event: records[0]?.event, isNew: true, isCancelled: false };
  }

  public async findFreeTime(request: FindFreeTimeRequest): Promise<ReadonlyArray<FreeSlot>> {
    const start: number = Date.parse(request.start);
    const end: number = Date.parse(request.end);
    const settings: CalendarSettings = this.settings();
    const zone: string = this.viewTimeZone();
    const occurrences: ReadonlyArray<CalendarOccurrence> = await this.listOccurrences(
      start,
      end,
      request.calendarIds === undefined,
    );
    const busy: ReadonlyArray<BusyInterval> = occurrences
      .filter(
        (occurrence: CalendarOccurrence): boolean =>
          !occurrence.isAllDay &&
          occurrence.showAs !== ShowAs.Free &&
          occurrence.myResponse !== ResponseStatus.Declined &&
          (request.calendarIds === undefined || request.calendarIds.includes(occurrence.calendarId)),
      )
      .map((occurrence: CalendarOccurrence): BusyInterval => ({
        start: eventTimeRange(occurrence.start, zone),
        end: eventTimeRange(occurrence.end, zone),
      }));
    return findFreeSlots({
      busy,
      start,
      end,
      durationMinutes: request.durationMinutes,
      workingHoursOnly: request.workingHoursOnly,
      workingDays: settings.workingDays,
      workingHoursStart: settings.workingHoursStart,
      workingHoursEnd: settings.workingHoursEnd,
      timeZone: zone,
      limit: 20,
    });
  }

  /** The calendar new events go in: the user's default if they can write to it, else Orbit's own. */
  public async defaultCalendarId(): Promise<CalendarId> {
    const chosen: CalendarId | undefined = this.settings().defaultCalendarId;
    const calendar: CalendarRecord | undefined =
      chosen === undefined ? undefined : await this.deps.calendars.get(chosen);
    if (calendar !== undefined && !calendar.isReadOnly && calendar.source !== CalendarSourceKind.Subscribed) {
      return calendar.id;
    }
    return (await this.ensureLocalCalendar()).id;
  }

  public async calendarRecord(calendarId: CalendarId): Promise<CalendarRecord> {
    return this.calendar(calendarId);
  }

  /** Gives account calendars found by a sync a colour of their own. */
  public nextColor(index: number): CalendarColor {
    return colorCycle[index % colorCycle.length] ?? CalendarColor.Blue;
  }

  private async create(
    calendar: CalendarRecord,
    draft: EventDraft,
    uid: string = this.deps.ids.uid(),
    exceptionDates: ReadonlyArray<string> = [],
    notifyAttendees?: boolean,
  ): Promise<CalendarEvent> {
    const event: CalendarEvent = {
      id: this.deps.ids.eventId(),
      calendarId: calendar.id,
      uid,
      ...this.fieldsOf(draft, []),
      recurrence: draft.recurrence,
      exceptionDates,
      isSeriesInstance: false,
      organizer: await this.organizerOf(calendar, draft, undefined),
      myResponse: ResponseStatus.None,
      isInvitation: false,
      isReadOnly: false,
      updatedAt: this.now(),
    };
    await this.store(calendar, { event, syncState: SyncState.Synced }, OutboxOperation.Create, {
      scope: EditScope.Series,
      addVideoCall: draft.addVideoCall === true && draft.onlineMeetingUrl === '' ? true : undefined,
      notifyAttendees,
    });
    return event;
  }

  /**
   * Who organises a meeting: the account an account calendar belongs to, or for one of Orbit's own
   * calendars the mail account the user chose to send its invitations from. An event nobody is
   * invited to has none.
   */
  private async organizerOf(
    calendar: CalendarRecord,
    draft: EventDraft,
    existing: CalendarPerson | undefined,
  ): Promise<CalendarPerson | undefined> {
    if (draft.attendees.length === 0) {
      return existing;
    }
    if (calendar.accountId !== undefined) {
      const owner: Account | undefined = await this.deps.accounts.get(calendar.accountId);
      return existing ?? (owner === undefined ? undefined : { email: owner.email, name: owner.displayName });
    }
    if (calendar.source !== CalendarSourceKind.Local || draft.organizerAccountId === undefined) {
      return existing;
    }
    const sender: Account | undefined = (await this.deps.accounts.mailAccounts()).find(
      (account: Account): boolean => account.id === draft.organizerAccountId,
    );
    return sender === undefined ? existing : { email: sender.email, name: sender.displayName };
  }

  /**
   * Moves an event to another calendar. One occurrence of a series goes as a one-off event, and
   * only that date leaves the series. A whole series Orbit expands goes with its deleted dates and
   * changed occurrences. A whole Outlook or Google series is refused: those services only take a
   * series' pattern, so its changed and deleted occurrences would be lost on the way.
   */
  private async move(
    existing: EventRecord,
    calendar: CalendarRecord,
    request: SaveEventRequest,
  ): Promise<CalendarEvent> {
    const { event } = existing;
    const isPartOfSeries: boolean =
      event.recurrence !== undefined || event.recurrenceId !== undefined || event.isSeriesInstance;
    if (isPartOfSeries && request.scope === EditScope.Occurrence) {
      const created: CalendarEvent = await this.create(calendar, { ...request.draft, recurrence: undefined });
      await this.deleteEvent({
        eventId: event.id,
        scope: EditScope.Occurrence,
        occurrenceStart: request.occurrenceStart ?? event.recurrenceId,
      });
      return created;
    }
    if (event.isSeriesInstance) {
      throw new CalendarStoreError(
        'A repeating Outlook or Google event can only move to another calendar one occurrence at a time.',
      );
    }
    const series: ReadonlyArray<EventRecord> = await this.deps.events.series(event.calendarId, event.uid);
    const master: CalendarEvent | undefined = series.find(
      (record: EventRecord): boolean =>
        record.event.recurrence !== undefined && record.event.recurrenceId === undefined,
    )?.event;
    if (master === undefined) {
      const created: CalendarEvent = await this.create(calendar, request.draft);
      await this.deleteEvent({ eventId: event.id, scope: EditScope.Series });
      return created;
    }
    const uid: string = this.deps.ids.uid();
    const shift: (value: string) => string = (value: string): string =>
      master.isAllDay === request.draft.isAllDay
        ? shiftWithSeries(value, master.start, request.draft.start, master.timeZone)
        : value;
    const overrides: ReadonlyArray<EventRecord> = series
      .filter((record: EventRecord): boolean => record.event.recurrenceId !== undefined)
      .map((record: EventRecord): EventRecord => ({
        event: {
          ...this.shiftedOverride(record.event, shift),
          id: this.deps.ids.eventId(),
          calendarId: calendar.id,
          uid,
          isReadOnly: false,
        },
        syncState: isRemote(calendar) ? SyncState.Pending : SyncState.Synced,
      }));
    // Outlook and Google expand a new series themselves from its pattern alone.
    const carriesExceptions: boolean =
      calendar.source !== CalendarSourceKind.Microsoft && calendar.source !== CalendarSourceKind.Google;
    if (carriesExceptions) {
      await this.deps.events.saveAll(overrides);
    }
    const created: CalendarEvent = await this.create(
      calendar,
      request.draft,
      uid,
      carriesExceptions ? master.exceptionDates.map(shift) : [],
    );
    await this.deleteEvent({ eventId: master.id, scope: EditScope.Series });
    return created;
  }

  /**
   * "This and following": the series ends just before the chosen occurrence, and a new series
   * starts from it with the user's changes, taking along the later deleted dates and changed
   * occurrences (moved as the series moved). Earlier occurrences are untouched. A counted series
   * keeps its count across the two, unless the user changed the repeat.
   */
  private async splitSeries(
    existing: EventRecord,
    target: CalendarRecord,
    request: SaveEventRequest,
  ): Promise<CalendarEvent> {
    if (existing.event.isSeriesInstance) {
      return this.splitProviderSeries(existing, target, request);
    }
    const source: CalendarRecord = await this.calendar(existing.event.calendarId);
    this.writable(source);
    const series: ReadonlyArray<EventRecord> = await this.deps.events.series(source.id, existing.event.uid);
    const master: EventRecord | undefined = series.find(
      (record: EventRecord): boolean =>
        record.event.recurrence !== undefined && record.event.recurrenceId === undefined,
    );
    const occurrenceStart: string | undefined = request.occurrenceStart ?? existing.event.recurrenceId;
    if (master === undefined || occurrenceStart === undefined || sameStart(occurrenceStart, master.event.start)) {
      // Nothing before it: the whole series changes.
      return this.saveEvent({ ...request, eventId: master?.event.id ?? existing.event.id, scope: EditScope.Series });
    }
    const rule: RecurrenceRule = master.event.recurrence ?? endedBefore(onceRule, occurrenceStart);
    const isLater: (value: string) => boolean = (value: string): boolean =>
      eventTimeRange(value, master.event.timeZone) >= eventTimeRange(occurrenceStart, master.event.timeZone);
    const shift: (value: string) => string = (value: string): string =>
      master.event.isAllDay === request.draft.isAllDay
        ? shiftWithSeries(value, occurrenceStart, request.draft.start, master.event.timeZone)
        : value;
    const before: number = occurrencesBefore(master.event, occurrenceStart);
    const keepsRule: boolean =
      sameRecurrenceRule(request.draft.recurrence, rule) || request.draft.recurrence === undefined;
    const newRule: RecurrenceRule | undefined = keepsRule
      ? rule.count === undefined
        ? rule
        : { ...rule, count: Math.max(1, rule.count - before) }
      : request.draft.recurrence;
    const uid: string = this.deps.ids.uid();
    const laterOverrides: ReadonlyArray<EventRecord> = series.filter(
      (record: EventRecord): boolean => record.event.recurrenceId !== undefined && isLater(record.event.recurrenceId),
    );
    const carried: ReadonlyArray<EventRecord> = laterOverrides
      .filter((record: EventRecord): boolean => !sameStart(record.event.recurrenceId, occurrenceStart))
      .map((record: EventRecord): EventRecord => ({
        event: {
          ...this.shiftedOverride(record.event, shift),
          id: this.deps.ids.eventId(),
          calendarId: target.id,
          uid,
          isReadOnly: false,
        },
        syncState: isRemote(target) ? SyncState.Pending : SyncState.Synced,
      }));
    await this.deps.events.saveAll(
      [],
      laterOverrides.map((record: EventRecord): CalendarEventId => record.event.id),
    );
    const ended: CalendarEvent = {
      ...master.event,
      recurrence: endedBefore(rule, occurrenceStart),
      exceptionDates: master.event.exceptionDates.filter((date: string): boolean => !isLater(date)),
      recurrenceDates: master.event.recurrenceDates?.filter((date: string): boolean => !isLater(date)),
      updatedAt: this.now(),
    };
    await this.store(source, { ...master, event: ended }, OutboxOperation.Update, {
      scope: EditScope.Series,
      repeat: { rule: ended.recurrence },
    });
    await this.deps.events.saveAll(carried);
    return this.create(
      target,
      { ...request.draft, recurrence: newRule },
      uid,
      master.event.exceptionDates.filter(isLater).map(shift),
    );
  }

  /**
   * "This and following" on an Outlook or Google series: the account's series is ended before the
   * occurrence, and a new series made from it; the account then expands both.
   */
  private async splitProviderSeries(
    existing: EventRecord,
    target: CalendarRecord,
    request: SaveEventRequest,
  ): Promise<CalendarEvent> {
    const source: CalendarRecord = await this.calendar(existing.event.calendarId);
    this.writable(source);
    const occurrenceStart: string = request.occurrenceStart ?? existing.event.start;
    if (request.draft.recurrence === undefined || existing.seriesRemoteId === undefined) {
      throw new CalendarStoreError('Orbit needs this series’ repeat from your account first. Try again when online.');
    }
    const later: ReadonlyArray<EventRecord> = (await this.deps.events.inCalendar(source.id)).filter(
      (record: EventRecord): boolean =>
        record.seriesRemoteId === existing.seriesRemoteId &&
        eventTimeRange(record.event.start, record.event.timeZone) >=
          eventTimeRange(occurrenceStart, record.event.timeZone),
    );
    await this.deps.events.saveAll(
      [],
      later.map((record: EventRecord): CalendarEventId => record.event.id),
    );
    await this.deps.outbox.add(source.id, existing.event.id, OutboxOperation.EndSeries, {
      seriesRemoteId: existing.seriesRemoteId,
      originalStart: occurrenceStart,
      uid: existing.event.uid,
      scope: EditScope.Series,
    });
    return this.create(target, request.draft);
  }

  /** Deletes "this and following": the series ends just before the occurrence. */
  private async endSeriesBefore(
    existing: EventRecord,
    calendar: CalendarRecord,
    occurrenceStart: string | undefined,
  ): Promise<void> {
    if (occurrenceStart === undefined) {
      throw new CalendarStoreError('Say which occurrence the series ends before.');
    }
    if (existing.event.isSeriesInstance) {
      if (existing.seriesRemoteId === undefined) {
        throw new CalendarStoreError('Orbit can’t find this series in your account.');
      }
      const later: ReadonlyArray<EventRecord> = (await this.deps.events.inCalendar(calendar.id)).filter(
        (record: EventRecord): boolean =>
          record.seriesRemoteId === existing.seriesRemoteId &&
          eventTimeRange(record.event.start, record.event.timeZone) >=
            eventTimeRange(occurrenceStart, record.event.timeZone),
      );
      await this.deps.events.saveAll(
        [],
        later.map((record: EventRecord): CalendarEventId => record.event.id),
      );
      await this.deps.outbox.add(calendar.id, existing.event.id, OutboxOperation.EndSeries, {
        seriesRemoteId: existing.seriesRemoteId,
        originalStart: occurrenceStart,
        uid: existing.event.uid,
        scope: EditScope.Series,
      });
      this.deps.requestSync();
      this.deps.changed('event');
      return;
    }
    const series: ReadonlyArray<EventRecord> = await this.deps.events.series(calendar.id, existing.event.uid);
    const master: EventRecord | undefined = series.find(
      (record: EventRecord): boolean =>
        record.event.recurrence !== undefined && record.event.recurrenceId === undefined,
    );
    if (master === undefined || sameStart(occurrenceStart, master.event.start)) {
      await this.deleteEvent({ eventId: master?.event.id ?? existing.event.id, scope: EditScope.Series });
      return;
    }
    const isLater: (value: string) => boolean = (value: string): boolean =>
      eventTimeRange(value, master.event.timeZone) >= eventTimeRange(occurrenceStart, master.event.timeZone);
    await this.deps.events.saveAll(
      [],
      series
        .filter(
          (record: EventRecord): boolean =>
            record.event.recurrenceId !== undefined && isLater(record.event.recurrenceId),
        )
        .map((record: EventRecord): CalendarEventId => record.event.id),
    );
    const ended: CalendarEvent = {
      ...master.event,
      recurrence: endedBefore(master.event.recurrence ?? onceRule, occurrenceStart),
      exceptionDates: master.event.exceptionDates.filter((date: string): boolean => !isLater(date)),
      recurrenceDates: master.event.recurrenceDates?.filter((date: string): boolean => !isLater(date)),
      updatedAt: this.now(),
    };
    await this.store(calendar, { ...master, event: ended }, OutboxOperation.Update, {
      scope: EditScope.Series,
      repeat: { rule: ended.recurrence },
    });
  }

  /** A changed occurrence moved with its series: still at its original time, it moves too. */
  private shiftedOverride(override: CalendarEvent, shift: (value: string) => string): CalendarEvent {
    const recurrenceId: string = override.recurrenceId ?? '';
    const isAtOriginalTime: boolean = sameStart(override.start, recurrenceId);
    return {
      ...override,
      recurrenceId: shift(recurrenceId),
      start: isAtOriginalTime ? shift(override.start) : override.start,
      end: isAtOriginalTime ? shift(override.end) : override.end,
      updatedAt: this.now(),
    };
  }

  private async overrideOccurrence(
    existing: EventRecord,
    calendar: CalendarRecord,
    request: SaveEventRequest,
  ): Promise<CalendarEvent> {
    const occurrenceStart: string | undefined = request.occurrenceStart;
    if (occurrenceStart === undefined) {
      throw new CalendarStoreError('Say which occurrence to change.');
    }
    const series: ReadonlyArray<EventRecord> = await this.deps.events.series(calendar.id, existing.event.uid);
    const current: EventRecord | undefined = series.find((record: EventRecord): boolean =>
      sameStart(record.event.recurrenceId, occurrenceStart),
    );
    const override: CalendarEvent = {
      ...existing.event,
      ...this.fieldsOf(request.draft, existing.event.attendees),
      id: current?.event.id ?? this.deps.ids.eventId(),
      recurrence: undefined,
      exceptionDates: [],
      recurrenceId: occurrenceStart,
      updatedAt: this.now(),
    };
    await this.deps.events.save({
      event: override,
      remoteId: existing.remoteId,
      etag: existing.etag,
      rawIcs: existing.rawIcs,
      syncState: isRemote(calendar) ? SyncState.Pending : SyncState.Synced,
    });
    if (isRemote(calendar)) {
      // CalDAV keeps a series and its changed occurrences in one object, so the series is written.
      await this.deps.outbox.add(calendar.id, existing.event.id, OutboxOperation.Update, { scope: EditScope.Series });
      this.deps.requestSync();
    }
    this.deps.changed('event');
    return override;
  }

  private async discardUnsent(record: UnsentRecord, current: EventRecord | undefined): Promise<void> {
    if (record.operation === OutboxOperation.Create) {
      // The account never had it.
      const series: ReadonlyArray<EventRecord> =
        current === undefined ? [] : await this.deps.events.series(record.calendarId, current.event.uid);
      await this.deps.events.saveAll(
        [],
        series.map((item: EventRecord): CalendarEventId => item.event.id),
      );
      return;
    }
    if (current !== undefined) {
      await this.deps.events.save({ ...current, syncState: SyncState.Synced });
    }
    // An incremental sync would not send the event again; a whole fetch brings the account's copy.
    const calendar: CalendarRecord | undefined = await this.deps.calendars.get(record.calendarId);
    if (calendar !== undefined) {
      await this.deps.calendars.save({ ...calendar, syncToken: undefined });
    }
  }

  private async keepMine(record: UnsentRecord, current: EventRecord | undefined): Promise<void> {
    const mine: CalendarEvent | undefined = record.event;
    if (mine === undefined) {
      return;
    }
    if (current === undefined) {
      // Deleted on the account meanwhile: the user's version goes back as a new event.
      await this.deps.events.save({ event: mine, syncState: SyncState.Pending });
      await this.deps.outbox.add(record.calendarId, mine.id, OutboxOperation.Create, { scope: EditScope.Series });
      return;
    }
    await this.deps.events.save({
      ...current,
      event: { ...mine, id: current.event.id, calendarId: current.event.calendarId, updatedAt: this.now() },
      syncState: SyncState.Pending,
    });
    await this.deps.outbox.add(record.calendarId, current.event.id, OutboxOperation.Update, record.payload);
  }

  /**
   * When a whole series Orbit expands moves (local and CalDAV calendars), its deleted dates and
   * changed occurrences move with it, on its own wall clock, so a deleted week stays deleted and a
   * changed week stays changed. A changed occurrence the user had moved keeps its own times; one
   * still at its original time moves with the series.
   * @returns Returns the series with its deleted dates moved; its changed occurrences are saved.
   */
  private async moveExceptions(
    calendar: CalendarRecord,
    before: CalendarEvent,
    after: CalendarEvent,
  ): Promise<CalendarEvent> {
    if (
      before.isSeriesInstance ||
      before.recurrenceId !== undefined ||
      before.recurrence === undefined ||
      sameStart(before.start, after.start) ||
      before.isAllDay !== after.isAllDay
    ) {
      return after;
    }
    const shift: (value: string) => string = (value: string): string =>
      shiftWithSeries(value, before.start, after.start, before.timeZone);
    const overrides: ReadonlyArray<EventRecord> = (await this.deps.events.series(calendar.id, before.uid)).filter(
      (record: EventRecord): boolean => record.event.recurrenceId !== undefined,
    );
    await this.deps.events.saveAll(
      overrides.map((record: EventRecord): EventRecord => ({
        ...record,
        syncState: isRemote(calendar) ? SyncState.Pending : record.syncState,
        event: this.shiftedOverride(record.event, shift),
      })),
    );
    return {
      ...after,
      exceptionDates: after.exceptionDates.map(shift),
      recurrenceDates: after.recurrenceDates?.map(shift),
    };
  }

  /**
   * How the user changed the repeat, if they did. A changed occurrence has no repeat to change. An
   * occurrence a provider expanded (Outlook, Google) doesn't know its series' rule, so only a rule
   * in the draft counts as a change; otherwise the draft is compared with the series' own rule.
   */
  private repeatChangeOf(existing: CalendarEvent, request: SaveEventRequest): RepeatChange | undefined {
    if (existing.recurrenceId !== undefined || (existing.isSeriesInstance && request.scope === EditScope.Occurrence)) {
      return undefined;
    }
    if (existing.isSeriesInstance) {
      if (request.repeatChanged !== undefined) {
        return request.repeatChanged ? { rule: request.draft.recurrence } : undefined;
      }
      return request.draft.recurrence === undefined ? undefined : { rule: request.draft.recurrence };
    }
    return sameRecurrenceRule(existing.recurrence, request.draft.recurrence)
      ? undefined
      : { rule: request.draft.recurrence };
  }

  private async store(
    calendar: CalendarRecord,
    record: EventRecord,
    operation: OutboxOperation,
    payload: OutboxPayload,
  ): Promise<void> {
    const remote: boolean = isRemote(calendar);
    await this.deps.events.save({ ...record, syncState: remote ? SyncState.Pending : SyncState.Synced });
    if (remote) {
      await this.deps.outbox.add(calendar.id, record.event.id, operation, payload);
      this.deps.requestSync();
    }
    this.deps.changed('event');
  }

  private fieldsOf(
    draft: EventDraft,
    previous: ReadonlyArray<CalendarAttendee>,
  ): Pick<
    CalendarEvent,
    | 'title'
    | 'location'
    | 'notes'
    | 'notesHtml'
    | 'onlineMeetingUrl'
    | 'isAllDay'
    | 'start'
    | 'end'
    | 'timeZone'
    | 'endTimeZone'
    | 'attendees'
    | 'reminderMinutes'
    | 'moreReminderMinutes'
    | 'showAs'
    | 'isPrivate'
    | 'categories'
    | 'color'
  > {
    return {
      title: draft.title.trim() === '' ? 'New event' : draft.title.trim(),
      location: draft.location.trim(),
      notes: draft.notes,
      notesHtml: draft.notesHtml,
      onlineMeetingUrl: draft.onlineMeetingUrl,
      isAllDay: draft.isAllDay,
      start: draft.start,
      end: draft.end,
      timeZone: draft.timeZone,
      endTimeZone: draft.endTimeZone === draft.timeZone ? undefined : draft.endTimeZone,
      attendees: draft.attendees.map((attendee: AttendeeDraft): CalendarAttendee => ({
        email: attendee.email.toLowerCase(),
        name: attendee.name,
        isOptional: attendee.isOptional,
        response:
          previous.find((old: CalendarAttendee): boolean => old.email === attendee.email.toLowerCase())?.response ??
          ResponseStatus.NeedsAction,
      })),
      reminderMinutes: draft.reminderMinutes,
      moreReminderMinutes: draft.moreReminderMinutes,
      showAs: draft.showAs,
      isPrivate: draft.isPrivate,
      categories: draft.categories,
      color: draft.color,
    };
  }

  private eventFromIcs(data: IcsEventData, calendar: CalendarRecord, id: CalendarEventId): CalendarEvent {
    return {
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
      isSeriesInstance: false,
      attendees: data.attendees,
      organizer: data.organizer,
      reminderMinutes: data.reminderMinutes,
      moreReminderMinutes: data.moreReminderMinutes,
      showAs: data.showAs,
      isPrivate: data.isPrivate,
      categories: data.categories,
      color: data.color,
      attachments: data.attachments,
      myResponse: this.myResponseOf(data),
      isInvitation: data.isInvitation,
      isReadOnly: false,
      updatedAt: this.now(),
    };
  }

  private myResponseOf(data: IcsEventData): ResponseStatus {
    if (!data.isInvitation) {
      return ResponseStatus.None;
    }
    return data.myResponse === ResponseStatus.None ? ResponseStatus.NeedsAction : data.myResponse;
  }

  private async invitationCalendar(): Promise<CalendarRecord> {
    // An imported invitation must not be written to an account calendar: the server would treat
    // the user as its organiser and invite everyone again.
    const chosen: CalendarId | undefined = this.settings().defaultCalendarId;
    const calendar: CalendarRecord | undefined =
      chosen === undefined ? undefined : await this.deps.calendars.get(chosen);
    return calendar?.source === CalendarSourceKind.Local ? calendar : this.ensureLocalCalendar();
  }

  private async summary(calendarId: CalendarId): Promise<CalendarSummary> {
    const summary: CalendarSummary | undefined = (await this.listCalendars()).find(
      (item: CalendarSummary): boolean => item.id === calendarId,
    );
    if (summary === undefined) {
      throw new CalendarStoreError('The calendar does not exist.');
    }
    return summary;
  }

  private async calendar(calendarId: CalendarId): Promise<CalendarRecord> {
    const calendar: CalendarRecord | undefined = await this.deps.calendars.get(calendarId);
    if (calendar === undefined) {
      throw new CalendarStoreError('The calendar does not exist.');
    }
    return calendar;
  }

  private writable(calendar: CalendarRecord): void {
    if (calendar.isReadOnly || calendar.source === CalendarSourceKind.Subscribed) {
      throw new CalendarReadOnlyError(`${calendar.name} is read-only.`);
    }
  }

  private async record(eventId: CalendarEventId): Promise<EventRecord> {
    const record: EventRecord | undefined = await this.deps.events.get(eventId);
    if (record === undefined) {
      throw new CalendarStoreError('The event does not exist.');
    }
    return record;
  }

  private now(): string {
    return new Date(this.deps.clock.now()).toISOString();
  }
}
