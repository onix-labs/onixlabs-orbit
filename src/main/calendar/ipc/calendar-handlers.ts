import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import type { CalendarOccurrence } from '@shared/calendar/models/calendar-occurrence';
import type { CalendarSettings } from '@shared/calendar/models/calendar-settings';
import type { CalendarSummary } from '@shared/calendar/models/calendar-summary';
import type { CalendarSyncStatus } from '@shared/calendar/models/calendar-sync-status';
import type { ReminderItem } from '@shared/calendar/models/reminder-item';
import type { UnsentChange } from '@shared/calendar/models/unsent-change';
import type { CalendarRequest } from '@shared/calendar/requests/calendar-request';
import type { CreateCalendarRequest } from '@shared/calendar/requests/create-calendar-request';
import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { EventRequest } from '@shared/calendar/requests/event-request';
import type { ExportResult } from '@shared/calendar/requests/export-result';
import type { ImportIcsRequest } from '@shared/calendar/requests/import-ics-request';
import type { ImportResult } from '@shared/calendar/requests/import-result';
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
import type { CalendarMeetings } from '../meetings/calendar-meetings';
import type { MeetingBefore } from '../meetings/meeting-before';
import type { SnoozeRequest } from '@shared/calendar/requests/snooze-request';
import type { SubscribeRequest } from '@shared/calendar/requests/subscribe-request';
import type { UpdateCalendarRequest } from '@shared/calendar/requests/update-calendar-request';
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
import { calendarGetSettingsContract } from '@shared/ipc/contracts/calendar-get-settings-contract';
import { calendarGetSyncStatusContract } from '@shared/ipc/contracts/calendar-get-sync-status-contract';
import { calendarImportIcsContract } from '@shared/ipc/contracts/calendar-import-ics-contract';
import { calendarListCalendarsContract } from '@shared/ipc/contracts/calendar-list-calendars-contract';
import { calendarListInvitationsContract } from '@shared/ipc/contracts/calendar-list-invitations-contract';
import { calendarListOccurrencesContract } from '@shared/ipc/contracts/calendar-list-occurrences-contract';
import { calendarListUnsentContract } from '@shared/ipc/contracts/calendar-list-unsent-contract';
import { calendarResolveUnsentContract } from '@shared/ipc/contracts/calendar-resolve-unsent-contract';
import { calendarRespondContract } from '@shared/ipc/contracts/calendar-respond-contract';
import { calendarSaveEventContract } from '@shared/ipc/contracts/calendar-save-event-contract';
import { calendarSearchAccountsContract } from '@shared/ipc/contracts/calendar-search-accounts-contract';
import { calendarSearchEventsContract } from '@shared/ipc/contracts/calendar-search-events-contract';
import { calendarSnoozeReminderContract } from '@shared/ipc/contracts/calendar-snooze-reminder-contract';
import { calendarSubscribeContract } from '@shared/ipc/contracts/calendar-subscribe-contract';
import { calendarSyncNowContract } from '@shared/ipc/contracts/calendar-sync-now-contract';
import { calendarUpdateCalendarContract } from '@shared/ipc/contracts/calendar-update-calendar-contract';
import { calendarUpdateSettingsContract } from '@shared/ipc/contracts/calendar-update-settings-contract';

import type { IpcRegistry } from '../../ipc/ipc-registry';
import type { CalendarService } from '../calendar-service';
import { normalizeSubscriptionUrl } from '../providers/subscription/normalize-subscription-url';
import type { ReminderService } from '../reminders/reminder-service';
import type { CalendarRecord } from '../storage/calendar-record';
import type { Clock } from '../support/clock';
import type { CalendarSync } from '../sync/calendar-sync';

/**
 * Answers the calendar's requests from windows.
 */
export class CalendarHandlers {
  public constructor(
    private readonly service: CalendarService,
    private readonly sync: CalendarSync,
    private readonly reminders: ReminderService,
    private readonly clock: Clock,
    private readonly meetings?: CalendarMeetings,
  ) {}

  public register(registry: IpcRegistry): void {
    registry.handle(calendarListCalendarsContract, async (): Promise<ReadonlyArray<CalendarSummary>> =>
      this.service.listCalendars(),
    );
    registry.handle(
      calendarListOccurrencesContract,
      async (request: OccurrenceRangeRequest): Promise<ReadonlyArray<CalendarOccurrence>> =>
        this.service.listOccurrences(Date.parse(request.start), Date.parse(request.end)),
    );
    registry.handle(calendarSearchEventsContract, async (request: SearchEventsRequest): Promise<SearchEventsResult> =>
      this.service.searchEvents(request.text, this.clock.now()),
    );
    registry.handle(calendarSearchAccountsContract, async (request: SearchEventsRequest): Promise<SearchEventsResult> =>
      this.service.placeFound(await this.sync.searchAccounts(request.text), this.clock.now()),
    );
    registry.handle(calendarListInvitationsContract, async (): Promise<ReadonlyArray<CalendarOccurrence>> =>
      this.service.pendingInvitations(this.clock.now()),
    );
    registry.handle(calendarGetEventContract, async (request: EventRequest): Promise<CalendarEvent> =>
      this.service.getEvent(request.eventId),
    );
    registry.handle(calendarSaveEventContract, async (request: SaveEventRequest): Promise<CalendarEvent> => {
      const before: MeetingBefore | undefined =
        request.eventId === undefined ? undefined : await this.meetings?.before(request.eventId);
      const saved: CalendarEvent = await this.service.saveEvent(request);
      await this.meetings?.saved(saved, before, request.notifyAttendees !== false);
      return saved;
    });
    registry.handle(calendarDeleteEventContract, async (request: DeleteEventRequest): Promise<undefined> => {
      const before: MeetingBefore | undefined = await this.meetings?.before(request.eventId);
      const event: CalendarEvent | undefined =
        before === undefined ? undefined : await this.service.getEvent(request.eventId);
      await this.service.deleteEvent(request);
      await this.meetings?.deleted(before, event, request.notifyAttendees !== false);
      return undefined;
    });
    registry.handle(calendarRespondContract, async (request: RespondRequest): Promise<RespondResult> => {
      const result: RespondResult = await this.service.respond(request);
      return this.meetings === undefined ? result : this.meetings.replied(request, result);
    });
    registry.handle(calendarCreateCalendarContract, async (request: CreateCalendarRequest): Promise<CalendarSummary> =>
      this.service.createCalendar(request.name, request.color),
    );
    registry.handle(calendarUpdateCalendarContract, async (request: UpdateCalendarRequest): Promise<CalendarSummary> =>
      this.service.updateCalendar(request),
    );
    registry.handle(calendarDeleteCalendarContract, async (request: CalendarRequest): Promise<undefined> => {
      await this.service.deleteCalendar(request.calendarId);
      return undefined;
    });
    registry.handle(calendarSubscribeContract, async (request: SubscribeRequest): Promise<CalendarSummary> => {
      const record: CalendarRecord = await this.service.addSubscription(
        normalizeSubscriptionUrl(request.url),
        request.name,
        request.color,
      );
      try {
        await this.sync.syncSubscription(record);
      } catch (error: unknown) {
        // A feed that cannot be read is not kept: the window shows why.
        await this.service.deleteCalendar(record.id);
        throw error;
      }
      const summary: CalendarSummary | undefined = (await this.service.listCalendars()).find(
        (calendar: CalendarSummary): boolean => calendar.id === record.id,
      );
      if (summary === undefined) {
        throw new Error('The subscription was not kept.');
      }
      return summary;
    });
    registry.handle(calendarImportIcsContract, async (request: ImportIcsRequest): Promise<ImportResult> =>
      this.service.importIcs(request.calendarId, request.text),
    );
    registry.handle(calendarExportIcsContract, async (request: CalendarRequest): Promise<ExportResult> =>
      this.service.exportIcs(request.calendarId),
    );
    registry.handle(calendarSyncNowContract, async (): Promise<CalendarSyncStatus> => {
      await this.sync.syncNow();
      return this.sync.status;
    });
    registry.handle(calendarGetSyncStatusContract, async (): Promise<CalendarSyncStatus> =>
      Promise.resolve(this.sync.status),
    );
    registry.handle(calendarGetSettingsContract, async (): Promise<CalendarSettings> =>
      Promise.resolve(this.service.settings()),
    );
    registry.handle(calendarUpdateSettingsContract, async (settings: CalendarSettings): Promise<CalendarSettings> =>
      this.service.updateSettings(settings),
    );
    registry.handle(calendarGetSeriesRuleContract, async (request: EventRequest): Promise<SeriesRuleResult> => ({
      rule: await this.sync.fetchSeriesRule(request.eventId),
    }));
    registry.handle(calendarKeepSeriesContract, async (request: EventRequest): Promise<KeptSeriesResult> => ({
      keptId: await this.service.keepSeries(request.eventId),
    }));
    registry.handle(calendarRestoreSeriesContract, async (request: RestoreSeriesRequest): Promise<undefined> => {
      await this.service.restoreSeries(request.keptId, request.madeEventId);
      return undefined;
    });
    registry.handle(calendarEnsureRangeContract, async (request: OccurrenceRangeRequest): Promise<undefined> => {
      await this.sync.ensureRange({ start: Date.parse(request.start), end: Date.parse(request.end) });
      return undefined;
    });
    registry.handle(calendarListUnsentContract, async (): Promise<ReadonlyArray<UnsentChange>> =>
      this.service.listUnsent(),
    );
    registry.handle(calendarResolveUnsentContract, async (request: ResolveUnsentRequest): Promise<undefined> => {
      await this.service.resolveUnsent(request);
      return undefined;
    });
    registry.handle(calendarListRemindersContract, async (): Promise<ReadonlyArray<ReminderItem>> =>
      this.reminders.list(),
    );
    registry.handle(calendarDismissReminderContract, async (request: ReminderRequest): Promise<undefined> => {
      await this.reminders.dismiss(request.reminderKey);
      return undefined;
    });
    registry.handle(calendarSnoozeReminderContract, async (request: SnoozeRequest): Promise<undefined> => {
      await this.reminders.snooze(request.reminderKey, request.minutes);
      return undefined;
    });
  }
}
