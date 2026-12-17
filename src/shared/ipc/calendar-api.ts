import type { AppendStagedFileRequest } from '../calendar/files/append-staged-file-request';
import type { ChosenEventFiles } from '../calendar/files/chosen-event-files';
import type { ReleaseStagedFilesRequest } from '../calendar/files/release-staged-files-request';
import type { SaveAttachmentRequest } from '../calendar/files/save-attachment-request';
import type { SaveAttachmentResult } from '../calendar/files/save-attachment-result';
import type { StageDroppedFileRequest } from '../calendar/files/stage-dropped-file-request';
import type { StagedEventFile } from '../calendar/files/staged-event-file';
import type { EventAttachment } from '../calendar/models/event-attachment';
import type { AttachmentRequest } from '../calendar/requests/attachment-request';
import type { OpenAttachmentResult } from '../calendar/requests/open-attachment-result';
import type { CalendarEvent } from '../calendar/models/calendar-event';
import type { CalendarOccurrence } from '../calendar/models/calendar-occurrence';
import type { CalendarPerson } from '../calendar/models/calendar-person';
import type { InvitationSender } from '../calendar/models/invitation-sender';
import type { CalendarSettings } from '../calendar/models/calendar-settings';
import type { CalendarSummary } from '../calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '../calendar/models/calendar-sync-status';
import type { CalendarTodo } from '../calendar/models/calendar-todo';
import type { ReminderItem } from '../calendar/models/reminder-item';
import type { UnsentChange } from '../calendar/models/unsent-change';
import type { CalendarChangeListener } from '../calendar/requests/calendar-change-listener';
import type { CalendarRequest } from '../calendar/requests/calendar-request';
import type { CalendarTodoRequest } from '../calendar/requests/calendar-todo-request';
import type { CreateCalendarRequest } from '../calendar/requests/create-calendar-request';
import type { DeleteEventRequest } from '../calendar/requests/delete-event-request';
import type { DueTodosRequest } from '../calendar/requests/due-todos-request';
import type { EventRequest } from '../calendar/requests/event-request';
import type { ExportResult } from '../calendar/requests/export-result';
import type { ImportIcsRequest } from '../calendar/requests/import-ics-request';
import type { ImportResult } from '../calendar/requests/import-result';
import type { MoveTodoRequest } from '../calendar/requests/move-todo-request';
import type { OccurrenceRangeRequest } from '../calendar/requests/occurrence-range-request';
import type { PrintCalendarRequest } from '../calendar/requests/print-calendar-request';
import type { ReminderRequest } from '../calendar/requests/reminder-request';
import type { ResolveUnsentRequest } from '../calendar/requests/resolve-unsent-request';
import type { RespondRequest } from '../calendar/requests/respond-request';
import type { RespondResult } from '../calendar/requests/respond-result';
import type { SaveEventRequest } from '../calendar/requests/save-event-request';
import type { SearchEventsRequest } from '../calendar/requests/search-events-request';
import type { SearchEventsResult } from '../calendar/requests/search-events-result';
import type { SavedPdfResult } from '../calendar/requests/saved-pdf-result';
import type { SeriesRuleResult } from '../calendar/requests/series-rule-result';
import type { KeptSeriesResult } from '../calendar/requests/kept-series-result';
import type { RestoreSeriesRequest } from '../calendar/requests/restore-series-request';
import type { SnoozeRequest } from '../calendar/requests/snooze-request';
import type { SchedulesRequest } from '../calendar/requests/schedules-request';
import type { SchedulesResult } from '../calendar/requests/schedules-result';
import type { SubscribeRequest } from '../calendar/requests/subscribe-request';
import type { SuggestPeopleRequest } from '../calendar/requests/suggest-people-request';
import type { UpdateCalendarRequest } from '../calendar/requests/update-calendar-request';
import type { Unsubscribe } from './unsubscribe';

/**
 * The calendar: its calendars, their events, invitations, reminders and settings.
 */
export interface CalendarApi {
  listCalendars(): Promise<ReadonlyArray<CalendarSummary>>;
  listOccurrences(request: OccurrenceRangeRequest): Promise<ReadonlyArray<CalendarOccurrence>>;
  listInvitations(): Promise<ReadonlyArray<CalendarOccurrence>>;
  getEvent(request: EventRequest): Promise<CalendarEvent>;
  saveEvent(request: SaveEventRequest): Promise<CalendarEvent>;
  deleteEvent(request: DeleteEventRequest): Promise<void>;
  respond(request: RespondRequest): Promise<RespondResult>;
  createCalendar(request: CreateCalendarRequest): Promise<CalendarSummary>;
  updateCalendar(request: UpdateCalendarRequest): Promise<CalendarSummary>;
  deleteCalendar(request: CalendarRequest): Promise<void>;
  subscribe(request: SubscribeRequest): Promise<CalendarSummary>;
  importIcs(request: ImportIcsRequest): Promise<ImportResult>;
  exportIcs(request: CalendarRequest): Promise<ExportResult>;
  syncNow(): Promise<CalendarSyncStatus>;
  getSyncStatus(): Promise<CalendarSyncStatus>;
  getSettings(): Promise<CalendarSettings>;
  updateSettings(settings: CalendarSettings): Promise<CalendarSettings>;
  snoozeReminder(request: SnoozeRequest): Promise<void>;
  /** The reminders that are due, snoozed or were missed. */
  listReminders(): Promise<ReadonlyArray<ReminderItem>>;
  dismissReminder(request: ReminderRequest): Promise<void>;
  /** Changes that did not reach the user's accounts, for them to settle. */
  listUnsent(): Promise<ReadonlyArray<UnsentChange>>;
  /** Fetches a span beyond the usual window from the accounts, for the view the user went to. */
  ensureRange(request: OccurrenceRangeRequest): Promise<void>;
  /** The repeat of the Outlook or Google series an occurrence belongs to. */
  getSeriesRule(request: EventRequest): Promise<SeriesRuleResult>;
  /** Keeps the series an event belongs to as it is, before a change that ⌘Z may take back. */
  keepSeries(request: EventRequest): Promise<KeptSeriesResult>;
  /** Puts a kept series back as it was, and sends that to its account. */
  restoreSeries(request: RestoreSeriesRequest): Promise<void>;
  /** The files attached to an event, asked of its account when it keeps them apart (Outlook). */
  listAttachments(request: EventRequest): Promise<ReadonlyArray<EventAttachment>>;
  /** Opens an event's attachment safely: a PDF in Orbit's PDF window, never a program. */
  openAttachment(request: AttachmentRequest): Promise<OpenAttachmentResult>;
  /** Saves a copy of an event's attachment where the user chooses, marked as downloaded. */
  saveAttachment(request: SaveAttachmentRequest): Promise<SaveAttachmentResult>;
  /** Shows the file chooser and keeps the files chosen, to add to an Outlook event when it is saved. */
  chooseEventFiles(): Promise<ChosenEventFiles>;
  /** Starts keeping a file dropped on the event window; its bytes follow with {@link appendStagedFile}. */
  stageDroppedFile(request: StageDroppedFileRequest): Promise<StagedEventFile>;
  appendStagedFile(request: AppendStagedFileRequest): Promise<void>;
  /** Lets go of files added and then removed, or never saved. */
  releaseStagedFiles(request: ReleaseStagedFilesRequest): Promise<void>;
  /** People to invite for what was typed, from those Mail knows. */
  suggestPeople(request: SuggestPeopleRequest): Promise<ReadonlyArray<CalendarPerson>>;
  /** The mail accounts that can send the invitations of a meeting on one of Orbit's own calendars. */
  listInvitationSenders(): Promise<ReadonlyArray<InvitationSender>>;
  /** When a meeting's people are free and busy, and times that suit them all. */
  getSchedules(request: SchedulesRequest): Promise<SchedulesResult>;
  resolveUnsent(request: ResolveUnsentRequest): Promise<void>;
  /** The open to-dos due on the days shown, from the to-dos part; none when it isn't there. */
  listDueTodos(request: DueTodosRequest): Promise<ReadonlyArray<CalendarTodo>>;
  /** Completes a to-do ticked on the calendar, in To-dos. */
  completeTodo(request: CalendarTodoRequest): Promise<void>;
  /** Gives a to-do dragged on the calendar its new due day and time, in To-dos. */
  moveTodo(request: MoveTodoRequest): Promise<void>;
  /** Finds events by their title, location, notes or people, each once, nearest to now first. */
  searchEvents(request: SearchEventsRequest): Promise<SearchEventsResult>;
  /**
   * Asks the accounts' servers for events beyond what this computer keeps. Their ids name nothing
   * stored: open one by going to its day, which fetches that day from the account.
   */
  searchAccounts(request: SearchEventsRequest): Promise<SearchEventsResult>;
  /** Prints a view through the system's print dialog. */
  print(request: PrintCalendarRequest): Promise<void>;
  /** Keeps a view as a PDF where the user chooses. */
  savePdf(request: PrintCalendarRequest): Promise<SavedPdfResult>;
  onChanged(listener: CalendarChangeListener): Unsubscribe;
}
