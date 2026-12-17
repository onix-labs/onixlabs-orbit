import type { AppendStagedFileRequest } from '@shared/calendar/files/append-staged-file-request';
import type { ChosenEventFiles } from '@shared/calendar/files/chosen-event-files';
import { isStagedEventFileId } from '@shared/calendar/files/is-staged-event-file-id';
import type { ReleaseStagedFilesRequest } from '@shared/calendar/files/release-staged-files-request';
import type { SaveAttachmentRequest } from '@shared/calendar/files/save-attachment-request';
import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { StageDroppedFileRequest } from '@shared/calendar/files/stage-dropped-file-request';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import type { StagedEventFileId } from '@shared/calendar/files/staged-event-file-id';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { AttachmentRequest } from '@shared/calendar/requests/attachment-request';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import { AccountProvider } from '@shared/accounts/account-provider';
import type { AccountId } from '@shared/accounts/account-id';
import { isAccountId } from '@shared/accounts/is-account-id';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import { CalendarColor } from '@shared/calendar/models/calendar-color';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';
import type { CalendarId } from '@shared/calendar/models/calendar-id';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { ShowAs } from '@shared/calendar/models/show-as';
import type { SchedulesRequest } from '@shared/calendar/requests/schedules-request';
import type { SchedulesResult } from '@shared/calendar/requests/schedules-result';
import type { SuggestPeopleRequest } from '@shared/calendar/requests/suggest-people-request';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import { defaultCalendarSettings } from '@shared/calendar/models/default-calendar-settings';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { EventDraft } from '@shared/calendar/models/event-draft';
import { isCalendarEventId } from '@shared/calendar/models/is-calendar-event-id';
import { isCalendarId } from '@shared/calendar/models/is-calendar-id';
import type { RecurrenceDay } from '@shared/calendar/models/recurrence-day';
import { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';
import { ResponseStatus } from '@shared/calendar/models/response-status';
import { responseStatusOfInvitation } from '@shared/calendar/models/response-status-of-invitation';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import type { IcsEventWrite } from '@shared/calendar/ical/ics-event-write';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';
import { expandEvents } from '@shared/calendar/recurrence/expand-events';
import type { ExpandedOccurrence } from '@shared/calendar/recurrence/expanded-occurrence';
import type { CalendarChange } from '@shared/calendar/requests/calendar-change';
import type { CalendarChangeListener } from '@shared/calendar/requests/calendar-change-listener';
import type { CalendarRequest } from '@shared/calendar/requests/calendar-request';
import type { CalendarTodoRequest } from '@shared/calendar/requests/calendar-todo-request';
import type { CreateCalendarRequest } from '@shared/calendar/requests/create-calendar-request';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { DueTodosRequest } from '@shared/calendar/requests/due-todos-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { ImportIcsRequest } from '@shared/calendar/requests/import-ics-request';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { MoveTodoRequest } from '@shared/calendar/requests/move-todo-request';
import type { OccurrenceRangeRequest } from '@shared/calendar/requests/occurrence-range-request';
import type { ReminderRequest } from '@shared/calendar/requests/reminder-request';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
import type { SavedPdfResult } from '@shared/calendar/requests/saved-pdf-result';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import type { RespondResult } from '@shared/calendar/requests/respond-result';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';
import type { SearchEventsRequest } from '@shared/calendar/requests/search-events-request';
import type { SearchEventsResult } from '@shared/calendar/requests/search-events-result';
import type { SeriesRuleResult } from '@shared/calendar/requests/series-rule-result';
import type { KeptSeriesResult } from '@shared/calendar/requests/kept-series-result';
import type { RestoreSeriesRequest } from '@shared/calendar/requests/restore-series-request';
import type { SnoozeRequest } from '@shared/calendar/requests/snooze-request';
import type { SubscribeRequest } from '@shared/calendar/requests/subscribe-request';
import type { UpdateCalendarRequest } from '@shared/calendar/requests/update-calendar-request';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { startOfWeek } from '@shared/calendar/time/start-of-week';
import { weekdayOf } from '@shared/calendar/time/weekday-of';
import { systemTimeZone } from '@shared/calendar/time/system-time-zone';
import { Weekday } from '@shared/calendar/time/weekday';
import type { CalendarApi } from '@shared/ipc/calendar-api';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

const me: string = 'you@outlook.com';

function calendarId(value: string): CalendarId {
  if (!isCalendarId(value)) {
    throw new Error(`${value} is not a calendar id.`);
  }
  return value;
}

function accountId(value: string): AccountId {
  if (!isAccountId(value)) {
    throw new Error(`${value} is not an account id.`);
  }
  return value;
}

const orbitCalendar: CalendarId = calendarId('calendar-preview-orbit');
const workCalendar: CalendarId = calendarId('calendar-preview-work');
const familyCalendar: CalendarId = calendarId('calendar-preview-family');
const holidayCalendar: CalendarId = calendarId('calendar-preview-holidays');

/**
 * An in-memory calendar for {@link PreviewOrbitBridge}: Orbit's own calendar, a pretend Outlook
 * and iCloud calendar, and a holiday subscription, with a believable week of events around today,
 * so the calendar's screens look real in tests and in a plain browser.
 */
export class PreviewCalendar implements CalendarApi {
  public readonly snoozed: Array<SnoozeRequest> = [];
  /** Changes that did not reach an account; tests put them here. */
  public unsent: Array<UnsentChange> = [];
  public readonly resolved: Array<ResolveUnsentRequest> = [];
  /** What was printed or saved as a PDF. */
  public readonly printed: Array<PrintCalendarRequest> = [];

  private calendars: Array<CalendarSummary>;
  private events: Array<CalendarEvent> = [];
  private settings: CalendarSettings = { ...defaultCalendarSettings, timeZone: '' };
  private readonly listeners: Set<CalendarChangeListener> = new Set<CalendarChangeListener>();
  private nextId: number = 1;
  /** Series kept before a change, each its events as they were. */
  private readonly kept: Map<string, ReadonlyArray<CalendarEvent>> = new Map<string, ReadonlyArray<CalendarEvent>>();
  private readonly zone: string = systemTimeZone();

  public constructor(private readonly now: number = Date.now()) {
    this.calendars = [
      this.summary(orbitCalendar, 'Orbit', CalendarColor.Blue, CalendarSourceKind.Local, ''),
      {
        ...this.summary(workCalendar, 'Calendar', CalendarColor.Teal, CalendarSourceKind.Microsoft, me),
        accountId: accountId(`account-${AccountProvider.Microsoft}`),
      },
      {
        ...this.summary(familyCalendar, 'Family', CalendarColor.Rose, CalendarSourceKind.ICloud, 'you@icloud.com'),
        accountId: accountId(`account-${AccountProvider.ICloud}`),
      },
      {
        ...this.summary(
          holidayCalendar,
          'UK holidays',
          CalendarColor.Green,
          CalendarSourceKind.Subscribed,
          'www.gov.uk',
        ),
        isReadOnly: true,
      },
    ];
    this.seed();
  }

  public async listCalendars(): Promise<ReadonlyArray<CalendarSummary>> {
    return Promise.resolve([...this.calendars]);
  }

  public async listOccurrences(request: OccurrenceRangeRequest): Promise<ReadonlyArray<CalendarOccurrence>> {
    return Promise.resolve(this.occurrences(Date.parse(request.start), Date.parse(request.end)));
  }

  public async listInvitations(): Promise<ReadonlyArray<CalendarOccurrence>> {
    return Promise.resolve(
      this.occurrences(this.now - 86_400_000, this.now + 180 * 86_400_000).filter(
        (occurrence: CalendarOccurrence): boolean =>
          occurrence.isInvitation && occurrence.myResponse === ResponseStatus.NeedsAction,
      ),
    );
  }

  public async getEvent(request: EventRequest): Promise<CalendarEvent> {
    return Promise.resolve(this.find(request.eventId));
  }

  public async saveEvent(request: SaveEventRequest): Promise<CalendarEvent> {
    const { draft } = request;
    const existing: CalendarEvent | undefined = request.eventId === undefined ? undefined : this.find(request.eventId);
    if (existing === undefined) {
      const created: CalendarEvent = this.eventOf(this.newId(), draft, `${this.newId()}@preview`);
      this.events.push(created);
      this.changed('event');
      return Promise.resolve(created);
    }
    if (existing.isInvitation) {
      return this.replace({
        ...existing,
        reminderMinutes: draft.reminderMinutes,
        moreReminderMinutes: draft.moreReminderMinutes,
      });
    }
    if (request.scope === EditScope.Occurrence && existing.recurrence !== undefined) {
      const override: CalendarEvent = {
        ...this.eventOf(this.newId(), draft, existing.uid),
        recurrence: undefined,
        recurrenceId: request.occurrenceStart,
      };
      this.events.push(override);
      this.changed('event');
      return Promise.resolve(override);
    }
    return this.replace({
      ...this.eventOf(existing.id, draft, existing.uid),
      recurrenceId: existing.recurrenceId,
      attendees: this.attendeesOf(draft, existing.attendees),
      organizer: existing.organizer,
    });
  }

  public async deleteEvent(request: DeleteEventRequest): Promise<void> {
    const event: CalendarEvent = this.find(request.eventId);
    const occurrenceStart: string | undefined = request.occurrenceStart;
    if (request.scope === EditScope.Occurrence && event.recurrence !== undefined && occurrenceStart !== undefined) {
      this.events = this.events.map((item: CalendarEvent): CalendarEvent =>
        item.id === event.id ? { ...item, exceptionDates: [...item.exceptionDates, occurrenceStart] } : item,
      );
    } else if (event.recurrenceId !== undefined && request.scope === EditScope.Occurrence) {
      this.events = this.events.filter((item: CalendarEvent): boolean => item.id !== event.id);
    } else {
      this.events = this.events.filter(
        (item: CalendarEvent): boolean => !(item.uid === event.uid && item.calendarId === event.calendarId),
      );
    }
    this.changed('event');
    await Promise.resolve();
  }

  public async respond(request: RespondRequest): Promise<RespondResult> {
    const status: ResponseStatus = responseStatusOfInvitation(request.response);
    const event: CalendarEvent = this.find(request.eventId);
    const answered: CalendarEvent = await this.replace({
      ...event,
      myResponse: status,
      attendees: event.attendees.map((attendee: CalendarAttendee): CalendarAttendee =>
        attendee.email === me ? { ...attendee, response: status } : attendee,
      ),
    });
    return { event: answered };
  }

  public async createCalendar(request: CreateCalendarRequest): Promise<CalendarSummary> {
    const created: CalendarSummary = this.summary(
      calendarId(`calendar-preview-${String(this.nextId++)}`),
      request.name,
      request.color,
      CalendarSourceKind.Local,
      '',
    );
    this.calendars.push(created);
    this.changed('calendars');
    return Promise.resolve(created);
  }

  public async updateCalendar(request: UpdateCalendarRequest): Promise<CalendarSummary> {
    let updated: CalendarSummary | undefined;
    this.calendars = this.calendars.map((calendar: CalendarSummary): CalendarSummary => {
      if (calendar.id !== request.calendarId) {
        return calendar;
      }
      updated = {
        ...calendar,
        name: request.name ?? calendar.name,
        color: request.color ?? calendar.color,
        isVisible: request.isVisible ?? calendar.isVisible,
      };
      return updated;
    });
    if (updated === undefined) {
      throw new Error('The calendar does not exist.');
    }
    this.changed('calendars');
    return Promise.resolve(updated);
  }

  public async deleteCalendar(request: CalendarRequest): Promise<void> {
    this.calendars = this.calendars.filter((calendar: CalendarSummary): boolean => calendar.id !== request.calendarId);
    this.events = this.events.filter((event: CalendarEvent): boolean => event.calendarId !== request.calendarId);
    this.changed('calendars');
    await Promise.resolve();
  }

  public async subscribe(request: SubscribeRequest): Promise<CalendarSummary> {
    const url: URL = new URL(request.url.replace(/^webcals?:/i, 'https:'));
    const created: CalendarSummary = {
      ...this.summary(
        calendarId(`calendar-preview-${String(this.nextId++)}`),
        request.name === '' ? url.host : request.name,
        request.color,
        CalendarSourceKind.Subscribed,
        url.host,
      ),
      isReadOnly: true,
    };
    this.calendars.push(created);
    this.changed('calendars');
    return Promise.resolve(created);
  }

  public async importIcs(request: ImportIcsRequest): Promise<ImportResult> {
    const events: ReadonlyArray<IcsEventData> = readIcsEvents(request.text, {
      fallbackTimeZone: this.zone,
      ownEmails: [me],
    }).events;
    for (const data of events) {
      this.events.push({
        ...this.eventOf(this.newId(), { ...data, calendarId: request.calendarId, attendees: [] }, data.uid),
        recurrence: data.recurrence,
        exceptionDates: data.exceptionDates,
        recurrenceDates: data.recurrenceDates,
        recurrenceId: data.recurrenceId,
      });
    }
    this.changed('import');
    return Promise.resolve({ added: events.length, updated: 0, skipped: 0 });
  }

  public async exportIcs(request: CalendarRequest): Promise<ExportResult> {
    const calendar: CalendarSummary | undefined = this.calendars.find(
      (item: CalendarSummary): boolean => item.id === request.calendarId,
    );
    const writes: ReadonlyArray<IcsEventWrite> = this.events
      .filter((event: CalendarEvent): boolean => event.calendarId === request.calendarId)
      .map((event: CalendarEvent): IcsEventWrite => ({
        event: { ...event, sequence: 0, isCancelled: false },
      }));
    return Promise.resolve({
      fileName: `${calendar?.name ?? 'Calendar'}.ics`,
      text: writeIcsCalendar(writes, { now: this.now, method: 'PUBLISH', calendarName: calendar?.name }),
    });
  }

  public async syncNow(): Promise<CalendarSyncStatus> {
    return this.getSyncStatus();
  }

  public async getSyncStatus(): Promise<CalendarSyncStatus> {
    return Promise.resolve({
      accountsAvailable: true,
      connectedAccounts: 2,
      isSyncing: false,
      lastSyncedAt: new Date(this.now).toISOString(),
    });
  }

  public async getSettings(): Promise<CalendarSettings> {
    return Promise.resolve(this.settings);
  }

  public async updateSettings(settings: CalendarSettings): Promise<CalendarSettings> {
    this.settings = settings;
    this.changed('settings');
    return Promise.resolve(settings);
  }

  public async snoozeReminder(request: SnoozeRequest): Promise<void> {
    this.snoozed.push(request);
    await Promise.resolve();
  }

  /** The preview's account series are Orbit's own, so none needs fetching. */
  public async getSeriesRule(_request: EventRequest): Promise<SeriesRuleResult> {
    return Promise.resolve({});
  }

  /** The preview keeps every series whole, as Orbit does its own calendar's. */
  public async keepSeries(request: EventRequest): Promise<KeptSeriesResult> {
    const event: CalendarEvent = this.find(request.eventId);
    if (event.isSeriesInstance || event.isInvitation) {
      return Promise.resolve({});
    }
    const keptId: string = `kept-${String(this.nextId++)}`;
    this.kept.set(
      keptId,
      this.events.filter((item: CalendarEvent): boolean => this.isSameSeries(item, event)),
    );
    return Promise.resolve({ keptId });
  }

  public async restoreSeries(request: RestoreSeriesRequest): Promise<void> {
    const kept: ReadonlyArray<CalendarEvent> | undefined = this.kept.get(request.keptId);
    const first: CalendarEvent | undefined = kept?.[0];
    if (kept === undefined || first === undefined) {
      throw new Error('This change can no longer be undone.');
    }
    const made: CalendarEvent | undefined = this.events.find(
      (item: CalendarEvent): boolean => item.id === request.madeEventId,
    );
    this.events = this.events.filter(
      (item: CalendarEvent): boolean =>
        !this.isSameSeries(item, first) && (made === undefined || !this.isSameSeries(item, made)),
    );
    this.events.push(...kept);
    this.changed('event');
    await Promise.resolve();
  }

  /** People Mail would suggest; tests may change them. */
  public people: ReadonlyArray<CalendarPerson> = [
    { email: 'ada@example.com', name: 'Ada Lovelace' },
    { email: 'grace@example.com', name: 'Grace Hopper' },
  ];

  /** Accounts that could send invitations; the preview has none unless a test adds them. */
  public invitationSenders: ReadonlyArray<InvitationSender> = [];

  public async suggestPeople(request: SuggestPeopleRequest): Promise<ReadonlyArray<CalendarPerson>> {
    const typed: string = request.query.trim().toLowerCase();
    return Promise.resolve(
      typed === ''
        ? []
        : this.people.filter(
            (person: CalendarPerson): boolean =>
              person.email.startsWith(typed) ||
              person.name
                .toLowerCase()
                .split(' ')
                .some((word: string): boolean => word.startsWith(typed)),
          ),
    );
  }

  public async listInvitationSenders(): Promise<ReadonlyArray<InvitationSender>> {
    return Promise.resolve(this.invitationSenders);
  }

  /** What the scheduling view is told; tests may change it. Unset, everyone is busy 13:00–14:00 UTC. */
  public schedules: SchedulesResult | undefined = undefined;

  public async getSchedules(request: SchedulesRequest): Promise<SchedulesResult> {
    const day: string = request.start.slice(0, 10);
    return Promise.resolve(
      this.schedules ?? {
        mine: [],
        people: request.emails.map((email: string): PersonSchedule => ({
          email: email.toLowerCase(),
          status: ScheduleStatus.Known,
          busy: [{ start: `${day}T13:00:00.000Z`, end: `${day}T14:00:00.000Z`, showAs: ShowAs.Busy }],
        })),
        suggestions: [],
      },
    );
  }

  /** Ranges asked for, for tests; the preview keeps everything already. */
  public readonly ensured: Array<OccurrenceRangeRequest> = [];

  public async ensureRange(request: OccurrenceRangeRequest): Promise<void> {
    this.ensured.push(request);
    await Promise.resolve();
  }

  /** Attachments opened, for tests. */
  public readonly openedAttachments: Array<AttachmentRequest> = [];

  public async listAttachments(request: EventRequest): Promise<ReadonlyArray<EventAttachment>> {
    return Promise.resolve(
      this.events.find((item: CalendarEvent): boolean => item.id === request.eventId)?.attachments ?? [],
    );
  }

  public async openAttachment(request: AttachmentRequest): Promise<OpenAttachmentResult> {
    this.openedAttachments.push(request);
    return Promise.resolve({ isOpened: true });
  }

  /** Attachments saved, for tests. */
  public readonly savedAttachments: Array<SaveAttachmentRequest> = [];
  /** What the file chooser answers next; tests put files here. */
  public filesToChoose: Array<StagedEventFile> = [];
  /** Files kept for events, with the bytes that arrived, for tests. */
  public readonly stagedFiles: Map<StagedEventFileId, number> = new Map<StagedEventFileId, number>();
  private nextStagedFile: number = 1;

  public async saveAttachment(request: SaveAttachmentRequest): Promise<SaveAttachmentResult> {
    this.savedAttachments.push(request);
    return Promise.resolve({ isSaved: true });
  }

  public async chooseEventFiles(): Promise<ChosenEventFiles> {
    const chosen: ReadonlyArray<StagedEventFile> = this.filesToChoose;
    this.filesToChoose = [];
    for (const file of chosen) {
      this.stagedFiles.set(file.id, file.size);
    }
    return Promise.resolve({ files: chosen, refused: [] });
  }

  public async stageDroppedFile(request: StageDroppedFileRequest): Promise<StagedEventFile> {
    const id: string = `event-file-${String(this.nextStagedFile++).padStart(32, '0')}`;
    if (!isStagedEventFileId(id)) {
      throw new Error('A preview file id did not have the expected shape.');
    }
    this.stagedFiles.set(id, 0);
    return Promise.resolve({
      id,
      name: request.name,
      contentType: request.contentType === '' ? 'application/octet-stream' : request.contentType,
      size: request.size,
    });
  }

  public async appendStagedFile(request: AppendStagedFileRequest): Promise<void> {
    this.stagedFiles.set(request.id, (this.stagedFiles.get(request.id) ?? 0) + request.bytes.byteLength);
    await Promise.resolve();
  }

  public async releaseStagedFiles(request: ReleaseStagedFilesRequest): Promise<void> {
    for (const id of request.ids) {
      this.stagedFiles.delete(id);
    }
    await Promise.resolve();
  }

  /** Reminders to list; tests put them here. */
  public reminders: Array<ReminderItem> = [];

  public async listReminders(): Promise<ReadonlyArray<ReminderItem>> {
    return Promise.resolve([...this.reminders]);
  }

  public async dismissReminder(request: ReminderRequest): Promise<void> {
    this.reminders = this.reminders.filter((item: ReminderItem): boolean => item.key !== request.reminderKey);
    this.changed('reminders');
    await Promise.resolve();
  }

  public async listUnsent(): Promise<ReadonlyArray<UnsentChange>> {
    return Promise.resolve([...this.unsent]);
  }

  public async resolveUnsent(request: ResolveUnsentRequest): Promise<void> {
    this.resolved.push(request);
    this.unsent = this.unsent.filter((change: UnsentChange): boolean => change.id !== request.id);
    this.changed('sync');
    await Promise.resolve();
  }

  /** Open to-dos with a due day, standing in for the to-dos part; tests put them here. */
  public todos: Array<CalendarTodo> = [];
  public readonly completedTodos: Array<string> = [];

  public async listDueTodos(request: DueTodosRequest): Promise<ReadonlyArray<CalendarTodo>> {
    return Promise.resolve(
      this.todos.filter((todo: CalendarTodo): boolean => todo.due.date >= request.from && todo.due.date <= request.to),
    );
  }

  public async completeTodo(request: CalendarTodoRequest): Promise<void> {
    this.completedTodos.push(request.todoId);
    this.todos = this.todos.filter((todo: CalendarTodo): boolean => todo.id !== request.todoId);
    await Promise.resolve();
  }

  public async moveTodo(request: MoveTodoRequest): Promise<void> {
    this.todos = this.todos.map((todo: CalendarTodo): CalendarTodo =>
      todo.id === request.todoId ? { ...todo, due: request.due } : todo,
    );
    await Promise.resolve();
  }

  /** Words found in the events' text, each event once at its nearest date within two years. */
  public async searchEvents(request: SearchEventsRequest): Promise<SearchEventsResult> {
    const words: ReadonlyArray<string> = request.text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) ?? [];
    if (words.length === 0) {
      return Promise.resolve({ upcoming: [], past: [] });
    }
    const visible: ReadonlySet<CalendarId> = new Set<CalendarId>(
      this.calendars
        .filter((calendar: CalendarSummary): boolean => calendar.isVisible)
        .map((calendar: CalendarSummary): CalendarId => calendar.id),
    );
    const matching: ReadonlySet<string> = new Set<string>(
      this.events
        .filter(
          (event: CalendarEvent): boolean =>
            visible.has(event.calendarId) &&
            words.every((word: string): boolean => this.searchTextOf(event).includes(word)),
        )
        .map((event: CalendarEvent): string => `${event.calendarId} ${event.uid}`),
    );
    const span: number = 2 * 366 * 86_400_000;
    const found: ReadonlyArray<CalendarOccurrence> = this.occurrences(this.now - span, this.now + span)
      .filter((occurrence: CalendarOccurrence): boolean => matching.has(`${occurrence.calendarId} ${occurrence.uid}`))
      .sort(
        (left: CalendarOccurrence, right: CalendarOccurrence): number =>
          Date.parse(left.start) - Date.parse(right.start),
      );
    const upcoming: Map<string, CalendarOccurrence> = new Map<string, CalendarOccurrence>();
    const past: Map<string, CalendarOccurrence> = new Map<string, CalendarOccurrence>();
    for (const occurrence of found) {
      const key: string = `${occurrence.calendarId} ${occurrence.uid}`;
      if (Date.parse(occurrence.end) > this.now) {
        if (!upcoming.has(key)) {
          upcoming.set(key, occurrence);
        }
      } else {
        past.delete(key);
        past.set(key, occurrence);
      }
    }
    return Promise.resolve({
      upcoming: [...upcoming.values()],
      past: [...past.entries()]
        .filter(([key]: [string, CalendarOccurrence]): boolean => !upcoming.has(key))
        .map(([, occurrence]: [string, CalendarOccurrence]): CalendarOccurrence => occurrence)
        .reverse(),
    });
  }

  /** The preview has no accounts: their servers find nothing. */
  public async searchAccounts(_request: SearchEventsRequest): Promise<SearchEventsResult> {
    return Promise.resolve({ upcoming: [], past: [] });
  }

  public async print(request: PrintCalendarRequest): Promise<void> {
    this.printed.push(request);
    await Promise.resolve();
  }

  public async savePdf(request: PrintCalendarRequest): Promise<SavedPdfResult> {
    this.printed.push(request);
    return Promise.resolve({ fileName: `${request.title}.pdf` });
  }

  public onChanged(listener: CalendarChangeListener): Unsubscribe {
    this.listeners.add(listener);
    return (): void => {
      this.listeners.delete(listener);
    };
  }

  private occurrences(start: number, end: number): ReadonlyArray<CalendarOccurrence> {
    const colors: ReadonlyMap<CalendarId, CalendarColor> = new Map<CalendarId, CalendarColor>(
      this.calendars.map((calendar: CalendarSummary): [CalendarId, CalendarColor] => [calendar.id, calendar.color]),
    );
    return expandEvents(
      this.events,
      start,
      end,
      this.settings.timeZone === '' ? this.zone : this.settings.timeZone,
    ).map((item: ExpandedOccurrence): CalendarOccurrence => ({
      eventId: item.event.id,
      calendarId: item.event.calendarId,
      uid: item.event.uid,
      occurrenceStart: item.occurrenceStart,
      title: item.event.title,
      location: item.event.location,
      onlineMeetingUrl: item.event.onlineMeetingUrl,
      isAllDay: item.event.isAllDay,
      start: item.start,
      end: item.end,
      timeZone: item.event.timeZone,
      isRecurring: item.event.recurrence !== undefined || item.event.recurrenceId !== undefined,
      isInvitation: item.event.isInvitation,
      myResponse: item.event.myResponse,
      hasAttendees: item.event.attendees.length > 0,
      reminderMinutes: item.event.reminderMinutes,
      moreReminderMinutes: item.event.moreReminderMinutes,
      color: item.event.color ?? colors.get(item.event.calendarId) ?? CalendarColor.Blue,
      categories: item.event.categories,
      isReadOnly: item.event.isReadOnly,
    }));
  }

  private searchTextOf(event: CalendarEvent): string {
    return [
      event.title,
      event.location,
      event.notes,
      ...event.attendees.flatMap((attendee: CalendarAttendee): ReadonlyArray<string> => [
        attendee.name,
        attendee.email,
      ]),
    ]
      .join(' ')
      .toLowerCase();
  }

  private summary(
    id: CalendarId,
    name: string,
    color: CalendarColor,
    source: CalendarSourceKind,
    accountLabel: string,
  ): CalendarSummary {
    return {
      id,
      name,
      color,
      source,
      accountLabel,
      isVisible: true,
      isReadOnly: false,
      lastSyncedAt: new Date(this.now).toISOString(),
    };
  }

  private find(id: CalendarEventId): CalendarEvent {
    const event: CalendarEvent | undefined = this.events.find((item: CalendarEvent): boolean => item.id === id);
    if (event === undefined) {
      throw new Error('The event does not exist.');
    }
    return event;
  }

  private isSameSeries(item: CalendarEvent, event: CalendarEvent): boolean {
    return item.uid === event.uid && item.calendarId === event.calendarId;
  }

  private async replace(event: CalendarEvent): Promise<CalendarEvent> {
    this.events = this.events.map((item: CalendarEvent): CalendarEvent => (item.id === event.id ? event : item));
    this.changed('event');
    return Promise.resolve(event);
  }

  private changed(reason: string): void {
    const change: CalendarChange = { reason };
    for (const listener of this.listeners) {
      listener(change);
    }
  }

  private newId(): CalendarEventId {
    const id: string = `event-preview-${String(this.nextId++)}`;
    if (!isCalendarEventId(id)) {
      throw new Error('Could not make an event id.');
    }
    return id;
  }

  private attendeesOf(draft: EventDraft, previous: ReadonlyArray<CalendarAttendee>): ReadonlyArray<CalendarAttendee> {
    return draft.attendees.map((attendee: EventDraft['attendees'][number]): CalendarAttendee => ({
      ...attendee,
      response:
        previous.find((old: CalendarAttendee): boolean => old.email === attendee.email)?.response ??
        ResponseStatus.NeedsAction,
    }));
  }

  private eventOf(id: CalendarEventId, draft: EventDraft, uid: string): CalendarEvent {
    const calendar: CalendarSummary | undefined = this.calendars.find(
      (item: CalendarSummary): boolean => item.id === draft.calendarId,
    );
    return {
      id,
      calendarId: draft.calendarId,
      uid,
      title: draft.title === '' ? 'New event' : draft.title,
      location: draft.location,
      notes: draft.notes,
      notesHtml: draft.notesHtml,
      onlineMeetingUrl: draft.onlineMeetingUrl,
      isAllDay: draft.isAllDay,
      start: draft.start,
      end: draft.end,
      timeZone: draft.timeZone,
      recurrence: draft.recurrence,
      exceptionDates: [],
      isSeriesInstance: false,
      attendees: this.attendeesOf(draft, []),
      reminderMinutes: draft.reminderMinutes,
      moreReminderMinutes: draft.moreReminderMinutes,
      showAs: draft.showAs,
      isPrivate: draft.isPrivate,
      categories: draft.categories,
      color: draft.color,
      myResponse: ResponseStatus.None,
      isInvitation: false,
      isReadOnly: calendar?.isReadOnly ?? false,
      updatedAt: new Date(this.now).toISOString(),
    };
  }

  private at(date: CivilDate, hour: number, minute: number): string {
    return new Date(instantFromZoned({ ...date, hour, minute, second: 0 }, this.zone)).toISOString();
  }

  private add(
    calendar: CalendarId,
    title: string,
    date: CivilDate,
    from: readonly [number, number],
    to: readonly [number, number],
    extra: Partial<CalendarEvent> = {},
  ): void {
    this.events.push({
      ...this.eventOf(
        this.newId(),
        {
          calendarId: calendar,
          title,
          location: '',
          notes: '',
          onlineMeetingUrl: '',
          isAllDay: false,
          start: this.at(date, from[0], from[1]),
          end: this.at(date, to[0], to[1]),
          timeZone: this.zone,
          attendees: [],
          reminderMinutes: 15,
        },
        `${title.toLowerCase().replace(/\W+/g, '-')}@preview`,
      ),
      ...extra,
    });
  }

  private seed(): void {
    const today: CivilDate = civilDateOf(this.now, this.zone);
    const monday: CivilDate = startOfWeek(today, Weekday.Monday);
    const day: (offset: number) => CivilDate = (offset: number): CivilDate => addDays(monday, offset);
    const alex: CalendarAttendee = {
      email: 'alex@contoso.com',
      name: 'Alex Price',
      response: ResponseStatus.Accepted,
      isOptional: false,
    };
    const you: CalendarAttendee = { email: me, name: 'You', response: ResponseStatus.Accepted, isOptional: false };
    this.add(workCalendar, 'Standup', day(0), [9, 30], [9, 45], {
      recurrence: {
        frequency: RecurrenceFrequency.Weekly,
        interval: 1,
        byDay: [Weekday.Monday, Weekday.Tuesday, Weekday.Wednesday, Weekday.Thursday, Weekday.Friday].map(
          (weekday: Weekday): RecurrenceDay => ({ weekday }),
        ),
        byMonthDay: [],
        byMonth: [],
        bySetPosition: [],
        weekStart: Weekday.Monday,
      },
      onlineMeetingUrl: 'https://teams.microsoft.com/l/meetup-join/preview-standup',
      attendees: [alex, you],
      organizer: { email: me, name: 'You' },
      reminderMinutes: 5,
    });
    this.add(workCalendar, '1:1 with Alex', day(1), [14, 0], [14, 30], { attendees: [alex, you], location: 'Room 4' });
    this.add(workCalendar, 'Design review', day(1), [14, 15], [15, 30], { location: 'Atrium' });
    this.add(orbitCalendar, 'Lunch with Priya', day(2), [12, 30], [13, 30], { location: 'Dishoom, King’s Cross' });
    // The invitation is always still to come, and in this week: tomorrow, or today on a Sunday. A
    // fixed weekday would leave it in the past (and off the invitations list) late in the week.
    const invitationDay: CivilDate = weekdayOf(today) === Weekday.Sunday ? today : addDays(today, 1);
    this.add(workCalendar, 'Quarterly review', invitationDay, [15, 0], [16, 0], {
      isInvitation: true,
      myResponse: ResponseStatus.NeedsAction,
      organizer: { email: 'alex@contoso.com', name: 'Alex Price' },
      attendees: [alex, { ...you, response: ResponseStatus.NeedsAction }],
      onlineMeetingUrl: 'https://teams.microsoft.com/l/meetup-join/preview-review',
      notes: 'Numbers for Q4 and the plan for next year.',
    });
    this.add(orbitCalendar, 'Dentist', day(4), [10, 0], [10, 45], { location: 'Smile Studio' });
    this.add(orbitCalendar, 'Focus time', day(4), [13, 0], [16, 0], { reminderMinutes: undefined });
    this.add(familyCalendar, 'Dinner at Mum and Dad’s', day(5), [19, 0], [21, 30]);
    this.events.push({
      ...this.eventOf(
        this.newId(),
        {
          calendarId: familyCalendar,
          title: 'Sam’s birthday',
          location: '',
          notes: '',
          onlineMeetingUrl: '',
          isAllDay: true,
          start: formatCivilDate(day(6)),
          end: formatCivilDate(day(7)),
          timeZone: this.zone,
          attendees: [],
        },
        'sams-birthday@preview',
      ),
      recurrence: {
        frequency: RecurrenceFrequency.Yearly,
        interval: 1,
        byDay: [],
        byMonthDay: [],
        byMonth: [],
        bySetPosition: [],
        weekStart: Weekday.Monday,
      },
    });
    this.events.push({
      ...this.eventOf(
        this.newId(),
        {
          calendarId: holidayCalendar,
          title: 'Christmas Day',
          location: '',
          notes: '',
          onlineMeetingUrl: '',
          isAllDay: true,
          start: `${String(today.year)}-12-25`,
          end: `${String(today.year)}-12-26`,
          timeZone: this.zone,
          attendees: [],
        },
        'christmas@preview',
      ),
      isReadOnly: true,
    });
  }
}
