import type { AppendStagedFileRequest } from '@shared/calendar/files/append-staged-file-request';
import type { ChosenEventFiles } from '@shared/calendar/files/chosen-event-files';
import type { ReleaseStagedFilesRequest } from '@shared/calendar/files/release-staged-files-request';
import type { SaveAttachmentRequest } from '@shared/calendar/files/save-attachment-request';
import type { SaveAttachmentResult } from '@shared/calendar/files/save-attachment-result';
import type { StageDroppedFileRequest } from '@shared/calendar/files/stage-dropped-file-request';
import type { StagedEventFile } from '@shared/calendar/files/staged-event-file';
import { calendarAppendStagedFileContract } from '@shared/ipc/contracts/calendar-append-staged-file-contract';
import { calendarChooseEventFilesContract } from '@shared/ipc/contracts/calendar-choose-event-files-contract';
import { calendarReleaseStagedFilesContract } from '@shared/ipc/contracts/calendar-release-staged-files-contract';
import { calendarSaveAttachmentContract } from '@shared/ipc/contracts/calendar-save-attachment-contract';
import { calendarStageDroppedFileContract } from '@shared/ipc/contracts/calendar-stage-dropped-file-contract';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { AttachmentRequest } from '@shared/calendar/requests/attachment-request';
import type { OpenAttachmentResult } from '@shared/calendar/requests/open-attachment-result';
import { calendarListAttachmentsContract } from '@shared/ipc/contracts/calendar-list-attachments-contract';
import { calendarOpenAttachmentContract } from '@shared/ipc/contracts/calendar-open-attachment-contract';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import type { CalendarTodo } from '@shared/calendar/models/calendar-todo';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import type { CalendarChange } from '@shared/calendar/requests/calendar-change';
import type { CalendarChangeListener } from '@shared/calendar/requests/calendar-change-listener';
import type { CalendarRequest } from '@shared/calendar/requests/calendar-request';
import type { CalendarTodoRequest } from '@shared/calendar/requests/calendar-todo-request';
import type { CreateCalendarRequest } from '@shared/calendar/requests/create-calendar-request';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { DueTodosRequest } from '@shared/calendar/requests/due-todos-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { PrintCalendarRequest } from '@shared/calendar/requests/print-calendar-request';
import type { SavedPdfResult } from '@shared/calendar/requests/saved-pdf-result';
import type { ImportIcsRequest } from '@shared/calendar/requests/import-ics-request';
import type { ImportResult } from '@shared/calendar/requests/import-result';
import type { MoveTodoRequest } from '@shared/calendar/requests/move-todo-request';
import type { OccurrenceRangeRequest } from '@shared/calendar/requests/occurrence-range-request';
import type { ReminderRequest } from '@shared/calendar/requests/reminder-request';
import type { ResolveUnsentRequest } from '@shared/calendar/requests/resolve-unsent-request';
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
import type { CalendarApi } from '@shared/ipc/calendar-api';
import { calendarChangedContract } from '@shared/ipc/contracts/calendar-changed-contract';
import { calendarCompleteTodoContract } from '@shared/ipc/contracts/calendar-complete-todo-contract';
import { calendarCreateCalendarContract } from '@shared/ipc/contracts/calendar-create-calendar-contract';
import { calendarDeleteCalendarContract } from '@shared/ipc/contracts/calendar-delete-calendar-contract';
import { calendarDeleteEventContract } from '@shared/ipc/contracts/calendar-delete-event-contract';
import { calendarDismissReminderContract } from '@shared/ipc/contracts/calendar-dismiss-reminder-contract';
import { calendarListRemindersContract } from '@shared/ipc/contracts/calendar-list-reminders-contract';
import { calendarEnsureRangeContract } from '@shared/ipc/contracts/calendar-ensure-range-contract';
import { calendarExportIcsContract } from '@shared/ipc/contracts/calendar-export-ics-contract';
import { calendarGetEventContract } from '@shared/ipc/contracts/calendar-get-event-contract';
import { calendarGetSeriesRuleContract } from '@shared/ipc/contracts/calendar-get-series-rule-contract';
import { calendarKeepSeriesContract } from '@shared/ipc/contracts/calendar-keep-series-contract';
import { calendarRestoreSeriesContract } from '@shared/ipc/contracts/calendar-restore-series-contract';
import { calendarListInvitationSendersContract } from '@shared/ipc/contracts/calendar-list-invitation-senders-contract';
import { calendarSuggestPeopleContract } from '@shared/ipc/contracts/calendar-suggest-people-contract';
import { calendarGetSchedulesContract } from '@shared/ipc/contracts/calendar-get-schedules-contract';
import type { SchedulesRequest } from '@shared/calendar/requests/schedules-request';
import type { SchedulesResult } from '@shared/calendar/requests/schedules-result';
import type { CalendarPerson } from '@shared/calendar/models/calendar-person';
import type { InvitationSender } from '@shared/calendar/models/invitation-sender';
import type { SuggestPeopleRequest } from '@shared/calendar/requests/suggest-people-request';
import { calendarGetSettingsContract } from '@shared/ipc/contracts/calendar-get-settings-contract';
import { calendarGetSyncStatusContract } from '@shared/ipc/contracts/calendar-get-sync-status-contract';
import { calendarImportIcsContract } from '@shared/ipc/contracts/calendar-import-ics-contract';
import { calendarListCalendarsContract } from '@shared/ipc/contracts/calendar-list-calendars-contract';
import { calendarListDueTodosContract } from '@shared/ipc/contracts/calendar-list-due-todos-contract';
import { calendarListInvitationsContract } from '@shared/ipc/contracts/calendar-list-invitations-contract';
import { calendarListOccurrencesContract } from '@shared/ipc/contracts/calendar-list-occurrences-contract';
import { calendarListUnsentContract } from '@shared/ipc/contracts/calendar-list-unsent-contract';
import { calendarMoveTodoContract } from '@shared/ipc/contracts/calendar-move-todo-contract';
import { calendarResolveUnsentContract } from '@shared/ipc/contracts/calendar-resolve-unsent-contract';
import { calendarRespondContract } from '@shared/ipc/contracts/calendar-respond-contract';
import { calendarSaveEventContract } from '@shared/ipc/contracts/calendar-save-event-contract';
import { calendarSearchAccountsContract } from '@shared/ipc/contracts/calendar-search-accounts-contract';
import { calendarSearchEventsContract } from '@shared/ipc/contracts/calendar-search-events-contract';
import { calendarSnoozeReminderContract } from '@shared/ipc/contracts/calendar-snooze-reminder-contract';
import { calendarSubscribeContract } from '@shared/ipc/contracts/calendar-subscribe-contract';
import { calendarSyncNowContract } from '@shared/ipc/contracts/calendar-sync-now-contract';
import { calendarPrintContract } from '@shared/ipc/contracts/calendar-print-contract';
import { calendarSavePdfContract } from '@shared/ipc/contracts/calendar-save-pdf-contract';
import { calendarUpdateCalendarContract } from '@shared/ipc/contracts/calendar-update-calendar-contract';
import { calendarUpdateSettingsContract } from '@shared/ipc/contracts/calendar-update-settings-contract';
import type { Unsubscribe } from '@shared/ipc/unsubscribe';

import { createInvoker } from './create-invoker';
import { createSubscriber } from './create-subscriber';
import type { Invoker } from './invoker';
import type { IpcRendererPort } from './ipc-renderer-port';
import type { Subscriber } from './subscriber';

/**
 * Builds the calendar part of `window.orbit`.
 * @param port The channel to the main process.
 * @returns Returns the API.
 */
export function createCalendarApi(port: IpcRendererPort): CalendarApi {
  const listCalendars: Invoker<undefined, ReadonlyArray<CalendarSummary>> = createInvoker(
    port,
    calendarListCalendarsContract,
  );
  const listOccurrences: Invoker<OccurrenceRangeRequest, ReadonlyArray<CalendarOccurrence>> = createInvoker(
    port,
    calendarListOccurrencesContract,
  );
  const listInvitations: Invoker<undefined, ReadonlyArray<CalendarOccurrence>> = createInvoker(
    port,
    calendarListInvitationsContract,
  );
  const getEvent: Invoker<EventRequest, CalendarEvent> = createInvoker(port, calendarGetEventContract);
  const saveEvent: Invoker<SaveEventRequest, CalendarEvent> = createInvoker(port, calendarSaveEventContract);
  const deleteEvent: Invoker<DeleteEventRequest, undefined> = createInvoker(port, calendarDeleteEventContract);
  const respond: Invoker<RespondRequest, RespondResult> = createInvoker(port, calendarRespondContract);
  const createCalendar: Invoker<CreateCalendarRequest, CalendarSummary> = createInvoker(
    port,
    calendarCreateCalendarContract,
  );
  const updateCalendar: Invoker<UpdateCalendarRequest, CalendarSummary> = createInvoker(
    port,
    calendarUpdateCalendarContract,
  );
  const deleteCalendar: Invoker<CalendarRequest, undefined> = createInvoker(port, calendarDeleteCalendarContract);
  const subscribe: Invoker<SubscribeRequest, CalendarSummary> = createInvoker(port, calendarSubscribeContract);
  const importIcs: Invoker<ImportIcsRequest, ImportResult> = createInvoker(port, calendarImportIcsContract);
  const exportIcs: Invoker<CalendarRequest, ExportResult> = createInvoker(port, calendarExportIcsContract);
  const syncNow: Invoker<undefined, CalendarSyncStatus> = createInvoker(port, calendarSyncNowContract);
  const getSyncStatus: Invoker<undefined, CalendarSyncStatus> = createInvoker(port, calendarGetSyncStatusContract);
  const getSettings: Invoker<undefined, CalendarSettings> = createInvoker(port, calendarGetSettingsContract);
  const updateSettings: Invoker<CalendarSettings, CalendarSettings> = createInvoker(
    port,
    calendarUpdateSettingsContract,
  );
  const snoozeReminder: Invoker<SnoozeRequest, undefined> = createInvoker(port, calendarSnoozeReminderContract);
  const listUnsent: Invoker<undefined, ReadonlyArray<UnsentChange>> = createInvoker(port, calendarListUnsentContract);
  const resolveUnsent: Invoker<ResolveUnsentRequest, undefined> = createInvoker(port, calendarResolveUnsentContract);
  const getSeriesRule: Invoker<EventRequest, SeriesRuleResult> = createInvoker(port, calendarGetSeriesRuleContract);
  const keepSeries: Invoker<EventRequest, KeptSeriesResult> = createInvoker(port, calendarKeepSeriesContract);
  const restoreSeries: Invoker<RestoreSeriesRequest, undefined> = createInvoker(port, calendarRestoreSeriesContract);
  const listAttachments: Invoker<EventRequest, ReadonlyArray<EventAttachment>> = createInvoker(
    port,
    calendarListAttachmentsContract,
  );
  const openAttachment: Invoker<AttachmentRequest, OpenAttachmentResult> = createInvoker(
    port,
    calendarOpenAttachmentContract,
  );
  const saveAttachment: Invoker<SaveAttachmentRequest, SaveAttachmentResult> = createInvoker(
    port,
    calendarSaveAttachmentContract,
  );
  const chooseEventFiles: Invoker<undefined, ChosenEventFiles> = createInvoker(port, calendarChooseEventFilesContract);
  const stageDroppedFile: Invoker<StageDroppedFileRequest, StagedEventFile> = createInvoker(
    port,
    calendarStageDroppedFileContract,
  );
  const appendStagedFile: Invoker<AppendStagedFileRequest, undefined> = createInvoker(
    port,
    calendarAppendStagedFileContract,
  );
  const releaseStagedFiles: Invoker<ReleaseStagedFilesRequest, undefined> = createInvoker(
    port,
    calendarReleaseStagedFilesContract,
  );
  const suggestPeople: Invoker<SuggestPeopleRequest, ReadonlyArray<CalendarPerson>> = createInvoker(
    port,
    calendarSuggestPeopleContract,
  );
  const listInvitationSenders: Invoker<undefined, ReadonlyArray<InvitationSender>> = createInvoker(
    port,
    calendarListInvitationSendersContract,
  );
  const getSchedules: Invoker<SchedulesRequest, SchedulesResult> = createInvoker(port, calendarGetSchedulesContract);
  const searchEvents: Invoker<SearchEventsRequest, SearchEventsResult> = createInvoker(
    port,
    calendarSearchEventsContract,
  );
  const searchAccounts: Invoker<SearchEventsRequest, SearchEventsResult> = createInvoker(
    port,
    calendarSearchAccountsContract,
  );
  const ensureRange: Invoker<OccurrenceRangeRequest, undefined> = createInvoker(port, calendarEnsureRangeContract);
  const listReminders: Invoker<undefined, ReadonlyArray<ReminderItem>> = createInvoker(
    port,
    calendarListRemindersContract,
  );
  const dismissReminder: Invoker<ReminderRequest, undefined> = createInvoker(port, calendarDismissReminderContract);
  const listDueTodos: Invoker<DueTodosRequest, ReadonlyArray<CalendarTodo>> = createInvoker(
    port,
    calendarListDueTodosContract,
  );
  const completeTodo: Invoker<CalendarTodoRequest, undefined> = createInvoker(port, calendarCompleteTodoContract);
  const moveTodo: Invoker<MoveTodoRequest, undefined> = createInvoker(port, calendarMoveTodoContract);
  const print: Invoker<PrintCalendarRequest, undefined> = createInvoker(port, calendarPrintContract);
  const savePdf: Invoker<PrintCalendarRequest, SavedPdfResult> = createInvoker(port, calendarSavePdfContract);
  const onChanged: Subscriber<CalendarChange> = createSubscriber(port, calendarChangedContract);
  return {
    listCalendars: async (): Promise<ReadonlyArray<CalendarSummary>> => listCalendars(undefined),
    listOccurrences: async (request: OccurrenceRangeRequest): Promise<ReadonlyArray<CalendarOccurrence>> =>
      listOccurrences(request),
    listInvitations: async (): Promise<ReadonlyArray<CalendarOccurrence>> => listInvitations(undefined),
    getEvent: async (request: EventRequest): Promise<CalendarEvent> => getEvent(request),
    saveEvent: async (request: SaveEventRequest): Promise<CalendarEvent> => saveEvent(request),
    deleteEvent: async (request: DeleteEventRequest): Promise<void> => {
      await deleteEvent(request);
    },
    respond: async (request: RespondRequest): Promise<RespondResult> => respond(request),
    createCalendar: async (request: CreateCalendarRequest): Promise<CalendarSummary> => createCalendar(request),
    updateCalendar: async (request: UpdateCalendarRequest): Promise<CalendarSummary> => updateCalendar(request),
    deleteCalendar: async (request: CalendarRequest): Promise<void> => {
      await deleteCalendar(request);
    },
    subscribe: async (request: SubscribeRequest): Promise<CalendarSummary> => subscribe(request),
    importIcs: async (request: ImportIcsRequest): Promise<ImportResult> => importIcs(request),
    exportIcs: async (request: CalendarRequest): Promise<ExportResult> => exportIcs(request),
    syncNow: async (): Promise<CalendarSyncStatus> => syncNow(undefined),
    getSyncStatus: async (): Promise<CalendarSyncStatus> => getSyncStatus(undefined),
    getSettings: async (): Promise<CalendarSettings> => getSettings(undefined),
    updateSettings: async (settings: CalendarSettings): Promise<CalendarSettings> => updateSettings(settings),
    snoozeReminder: async (request: SnoozeRequest): Promise<void> => {
      await snoozeReminder(request);
    },
    listUnsent: async (): Promise<ReadonlyArray<UnsentChange>> => listUnsent(undefined),
    resolveUnsent: async (request: ResolveUnsentRequest): Promise<void> => {
      await resolveUnsent(request);
    },
    searchEvents: async (request: SearchEventsRequest): Promise<SearchEventsResult> => searchEvents(request),
    searchAccounts: async (request: SearchEventsRequest): Promise<SearchEventsResult> => searchAccounts(request),
    print: async (request: PrintCalendarRequest): Promise<void> => {
      await print(request);
    },
    savePdf: async (request: PrintCalendarRequest): Promise<SavedPdfResult> => savePdf(request),
    getSeriesRule: async (request: EventRequest): Promise<SeriesRuleResult> => getSeriesRule(request),
    keepSeries: async (request: EventRequest): Promise<KeptSeriesResult> => keepSeries(request),
    restoreSeries: async (request: RestoreSeriesRequest): Promise<void> => {
      await restoreSeries(request);
    },
    listAttachments: async (request: EventRequest): Promise<ReadonlyArray<EventAttachment>> => listAttachments(request),
    openAttachment: async (request: AttachmentRequest): Promise<OpenAttachmentResult> => openAttachment(request),
    saveAttachment: async (request: SaveAttachmentRequest): Promise<SaveAttachmentResult> => saveAttachment(request),
    chooseEventFiles: async (): Promise<ChosenEventFiles> => chooseEventFiles(undefined),
    stageDroppedFile: async (request: StageDroppedFileRequest): Promise<StagedEventFile> => stageDroppedFile(request),
    appendStagedFile: async (request: AppendStagedFileRequest): Promise<void> => {
      await appendStagedFile(request);
    },
    releaseStagedFiles: async (request: ReleaseStagedFilesRequest): Promise<void> => {
      await releaseStagedFiles(request);
    },
    suggestPeople: async (request: SuggestPeopleRequest): Promise<ReadonlyArray<CalendarPerson>> =>
      suggestPeople(request),
    listInvitationSenders: async (): Promise<ReadonlyArray<InvitationSender>> => listInvitationSenders(undefined),
    getSchedules: async (request: SchedulesRequest): Promise<SchedulesResult> => getSchedules(request),
    ensureRange: async (request: OccurrenceRangeRequest): Promise<void> => {
      await ensureRange(request);
    },
    listReminders: async (): Promise<ReadonlyArray<ReminderItem>> => listReminders(undefined),
    dismissReminder: async (request: ReminderRequest): Promise<void> => {
      await dismissReminder(request);
    },
    listDueTodos: async (request: DueTodosRequest): Promise<ReadonlyArray<CalendarTodo>> => listDueTodos(request),
    completeTodo: async (request: CalendarTodoRequest): Promise<void> => {
      await completeTodo(request);
    },
    moveTodo: async (request: MoveTodoRequest): Promise<void> => {
      await moveTodo(request);
    },
    onChanged: (listener: CalendarChangeListener): Unsubscribe => onChanged(listener),
  };
}
