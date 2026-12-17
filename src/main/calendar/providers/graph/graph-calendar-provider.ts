import type { Account } from '@shared/accounts/account';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import { InvitationResponse } from '@shared/calendar/models/invitation-response';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { ScheduleStatus } from '@shared/calendar/models/schedule-status';
import { addDays } from '@shared/calendar/time/add-days';
import type { CivilDate } from '@shared/calendar/time/civil-date';
import { civilDateOf } from '@shared/calendar/time/civil-date-of';
import { formatCivilDate } from '@shared/calendar/time/format-civil-date';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';
import { parseCivilDate } from '@shared/calendar/time/parse-civil-date';
import { formatInstant } from '@shared/calendar/time/format-instant';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import type { ZodSafeParseResult } from 'zod';

import type { AccessTokenSource } from '../../../accounts/access-token-source';
import { mailboxSettingsScope } from '../../../accounts/oauth/mailbox-settings-scope';
import { CategoryListOutcome } from '../../categories/category-list-outcome';
import type { RemoteCategory } from '../../categories/remote-category';
import type { RemoteCategoryList } from '../../categories/remote-category-list';
import { CalendarAuthError } from '../../http/calendar-auth-error';
import { CalendarConflictError } from '../../http/calendar-conflict-error';
import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpClient } from '../../http/http-client';
import type { HttpResponse } from '../../http/http-response';
import { onlyChangedFields } from '../../mapping/only-changed-fields';
import type { CalendarRecord } from '../../storage/calendar-record';
import type { EventRecord } from '../../storage/event-record';
import { EventField } from '../../storage/event-field';
import { EventFileError } from '../../attachments/event-file-error';
import type { QueuedRemoval } from '../../storage/queued-removal';
import { CalendarProvider } from '../calendar-provider';
import type { OutgoingEventFile } from '../outgoing-event-file';
import type { RemoteAttachmentTarget } from '../remote-attachment-target';
import type { RemoteCalendar } from '../remote-calendar';
import type { RemoteDelete } from '../remote-delete';
import type { RemoteEvent } from '../remote-event';
import type { RemoteFetchResult } from '../remote-fetch-result';
import type { RemoteResponse } from '../remote-response';
import type { RemoteSearch } from '../remote-search';
import type { RemoteSeriesEnd } from '../remote-series-end';
import type { RemoteWrite } from '../remote-write';
import type { RemoteWriteResult } from '../remote-write-result';
import type { SyncWindow } from '../sync-window';
import type { GraphScheduleDto } from './graph-schedule-dto';
import { graphSchedulesDtoSchema } from './graph-schedules-dto-schema';
import { personScheduleOfGraph } from './person-schedule-of-graph';
import { colorOfGraphCalendar } from './color-of-graph-calendar';
import type { GraphCalendarDto } from './graph-calendar-dto';
import type { GraphCategoryDto } from './graph-category-dto';
import { graphCategoryDtoSchema } from './graph-category-dto-schema';
import { graphCalendarDtoSchema } from './graph-calendar-dto-schema';
import { graphEventBody } from './graph-event-body';
import type { GraphEventDto } from './graph-event-dto';
import { graphEventDtoSchema } from './graph-event-dto-schema';
import type { GraphPageDto } from './graph-page-dto';
import { graphPageDtoSchema } from './graph-page-dto-schema';
import type { GraphRecurrenceDto } from './graph-recurrence-dto';
import { graphRecurrenceDtoSchema } from './graph-recurrence-dto-schema';
import { graphRecurrenceRuleOf } from './graph-recurrence-rule-of';
import type { GraphSeries } from './graph-series';
import type { GraphDeltaPage } from './graph-delta-page';
import type { GraphDeltaState } from './graph-delta-state';
import type { GraphRemovedDto } from './graph-removed-dto';
import { graphRemovedDtoSchema } from './graph-removed-dto-schema';
import type { GraphAttachmentDto } from './graph-attachment-dto';
import { graphAttachmentDtoSchema, graphAttachmentPageDtoSchema } from './graph-attachment-dto-schema';
import type { GraphAttachmentPageDto } from './graph-attachment-page-dto';
import { graphUploadSessionDtoSchema } from './graph-upload-session-dto-schema';
import { isMicrosoftUploadAddress } from './is-microsoft-upload-address';
import { mapGraphEvent } from './map-graph-event';
import { readGraphDeltaState } from './read-graph-delta-state';
import { writeGraphDeltaState } from './write-graph-delta-state';

const base: string = 'https://graph.microsoft.com/v1.0';

/** A moment as `$filter` compares `start/dateTime`: UTC (asked for in the Prefer header), unmarked. */
function graphFilterTime(instant: number): string {
  return new Date(instant).toISOString().slice(0, 19);
}
const scopes: ReadonlyArray<string> = ['Calendars.ReadWrite'];
const maximumPages: number = 50;
/** Graph takes a file in one request only below 3 MB; larger ones go through an upload session. */
const smallAttachment: number = 3 * 1024 * 1024;
/** Each piece of an upload: a multiple of 320 KiB, as Graph asks, and under its 4 MB limit. */
const uploadChunk: number = 10 * 320 * 1024;
/** The window is fetched whole at least daily, so occurrences entering it at its far end arrive. */
const fullSyncInterval: number = 24 * 60 * 60_000;
const eventFields: string = [
  'id',
  'iCalUId',
  'subject',
  'body',
  'bodyPreview',
  'start',
  'end',
  'isAllDay',
  'isCancelled',
  'isOrganizer',
  'location',
  'attendees',
  'organizer',
  'responseStatus',
  'onlineMeeting',
  'onlineMeetingUrl',
  'isReminderOn',
  'reminderMinutesBeforeStart',
  'type',
  'seriesMasterId',
  'originalStartTimeZone',
  'originalEndTimeZone',
  'showAs',
  'sensitivity',
  'categories',
  'hasAttachments',
].join(',');

/** Where each part of an event goes in Graph's event body. */
const graphKeys: ReadonlyMap<EventField, ReadonlyArray<string>> = new Map<EventField, ReadonlyArray<string>>([
  [EventField.Title, ['subject']],
  [EventField.Notes, ['body']],
  [EventField.Location, ['location']],
  [EventField.Times, ['start', 'end', 'isAllDay']],
  [EventField.Attendees, ['attendees']],
  [EventField.Reminder, ['isReminderOn', 'reminderMinutesBeforeStart']],
  [EventField.ShowAs, ['showAs']],
  [EventField.Privacy, ['sensitivity']],
  [EventField.Categories, ['categories']],
]);

const responseActions: ReadonlyMap<InvitationResponse, string> = new Map<InvitationResponse, string>([
  [InvitationResponse.Accept, 'accept'],
  [InvitationResponse.Tentative, 'tentativelyAccept'],
  [InvitationResponse.Decline, 'decline'],
]);

/**
 * Microsoft calendars (Outlook.com and Microsoft 365) through Microsoft Graph, with the access
 * token mail's sign-in provides. Graph expands repeating events itself (`calendarView`), so each
 * occurrence arrives as its own event with the series' id beside it.
 */
export class GraphCalendarProvider extends CalendarProvider {
  public readonly source: CalendarSourceKind = CalendarSourceKind.Microsoft;

  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
    private readonly fallbackTimeZone: () => string,
    private readonly now: () => number = Date.now,
  ) {
    super();
  }

  public async listCalendars(account: Account): Promise<ReadonlyArray<RemoteCalendar>> {
    const items: ReadonlyArray<unknown> = await this.collect(
      account,
      `${base}/me/calendars?$select=id,name,color,hexColor,canEdit,isDefaultCalendar&$top=100`,
    );
    return items.flatMap((item: unknown): ReadonlyArray<RemoteCalendar> => {
      const parsed: ZodSafeParseResult<GraphCalendarDto> = graphCalendarDtoSchema.safeParse(item);
      if (!parsed.success) {
        return [];
      }
      return [
        {
          remoteId: parsed.data.id,
          name: parsed.data.name ?? 'Calendar',
          color: colorOfGraphCalendar(parsed.data),
          isReadOnly: parsed.data.canEdit === false,
        },
      ];
    });
  }

  public async fetchRange(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    return this.fetchView(account, calendar, window);
  }

  /**
   * Graph has no text search for events: `$search` works on messages and people only, and
   * `calendarView` (which expands series) takes no text filter. `/events` takes
   * `$filter=contains(subject,…)`, so Outlook is searched by title, with `start/dateTime` keeping
   * to the spans asked for. It lists single events and series masters, a master by its first date;
   * a master comes with its repeat, so Orbit places its nearest occurrence itself.
   */
  public override async searchEvents(
    account: Account,
    calendar: CalendarRecord,
    search: RemoteSearch,
  ): Promise<ReadonlyArray<RemoteEvent>> {
    if (search.words.length === 0 || search.spans.length === 0) {
      return [];
    }
    const words: string = search.words
      .map((word: string): string => `contains(subject,'${word.replace(/'/g, "''")}')`)
      .join(' and ');
    const spans: string = search.spans
      .map(
        (span: SyncWindow): string =>
          `(start/dateTime ge '${graphFilterTime(span.start)}' and start/dateTime lt '${graphFilterTime(span.end)}')`,
      )
      .join(' or ');
    const query: URLSearchParams = new URLSearchParams({
      $filter: `${words} and (${spans})`,
      $top: String(search.limit * search.spans.length),
      $select: `${eventFields},recurrence`,
    });
    const response: HttpResponse = await this.send(
      account,
      'GET',
      `${base}/me/calendars/${encodeURIComponent(calendar.remoteId ?? '')}/events?${query.toString()}`,
    );
    const page: GraphPageDto = graphPageDtoSchema.parse(this.json(response));
    return page.value.flatMap((item: unknown): ReadonlyArray<RemoteEvent> => {
      const parsed: ZodSafeParseResult<GraphEventDto> = graphEventDtoSchema.safeParse(item);
      if (!parsed.success || parsed.data.isCancelled === true) {
        return [];
      }
      const event: RemoteEvent = mapGraphEvent(parsed.data, this.fallbackTimeZone());
      const recurrence: ZodSafeParseResult<GraphRecurrenceDto> = graphRecurrenceDtoSchema.safeParse(
        typeof item === 'object' && item !== null && 'recurrence' in item ? item.recurrence : undefined,
      );
      if (parsed.data.type !== 'seriesMaster' || !recurrence.success) {
        return [event];
      }
      const rule: RecurrenceRule | undefined = graphRecurrenceRuleOf(
        recurrence.data,
        parsed.data.isAllDay === true,
        this.zoneOf(parsed.data),
      );
      return [{ ...event, data: { ...event.data, recurrence: rule } }];
    });
  }

  /**
   * The window through Graph's delta query: whole once a day, and between only what changed since
   * the last delta link (deleted events included), so a quiet calendar costs one small request.
   */
  public async fetchEvents(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const state: GraphDeltaState | undefined = readGraphDeltaState(calendar.syncToken);
    if (
      state !== undefined &&
      calendar.lastSyncedAt !== undefined &&
      this.now() - state.fullSyncAt < fullSyncInterval
    ) {
      try {
        return await this.fetchChanges(account, state);
      } catch (error: unknown) {
        // A delta link Graph no longer honours (410) starts over with the whole window.
        if (!(error instanceof CalendarHttpError) || error.status !== 410) {
          throw error;
        }
      }
    }
    const query: URLSearchParams = new URLSearchParams({
      startDateTime: formatInstant(window.start),
      endDateTime: formatInstant(window.end),
    });
    const page: GraphDeltaPage = await this.collectDelta(
      account,
      `${base}/me/calendars/${encodeURIComponent(calendar.remoteId ?? '')}/calendarView/delta?${query.toString()}`,
    );
    return {
      isUnchanged: false,
      events: this.eventsOf(page.items),
      syncToken:
        page.deltaLink === undefined
          ? undefined
          : writeGraphDeltaState({ fullSyncAt: this.now(), link: page.deltaLink }),
    };
  }

  private async fetchChanges(account: Account, state: GraphDeltaState): Promise<RemoteFetchResult> {
    const page: GraphDeltaPage = await this.collectDelta(account, state.link);
    const removed: Array<string> = [];
    for (const item of page.items) {
      const gone: ZodSafeParseResult<GraphRemovedDto> = graphRemovedDtoSchema.safeParse(item);
      const event: ZodSafeParseResult<GraphEventDto> = graphEventDtoSchema.safeParse(item);
      if (gone.success) {
        removed.push(gone.data.id);
      } else if (event.success && event.data.isCancelled === true) {
        removed.push(event.data.id);
      }
    }
    return {
      isUnchanged: page.items.length === 0,
      isIncremental: true,
      events: this.eventsOf(page.items),
      removedRemoteIds: removed,
      syncToken: writeGraphDeltaState({ fullSyncAt: state.fullSyncAt, link: page.deltaLink ?? state.link }),
    };
  }

  private eventsOf(items: ReadonlyArray<unknown>): ReadonlyArray<RemoteEvent> {
    return items.flatMap((item: unknown): ReadonlyArray<RemoteEvent> => {
      if (graphRemovedDtoSchema.safeParse(item).success) {
        return [];
      }
      const parsed: ZodSafeParseResult<GraphEventDto> = graphEventDtoSchema.safeParse(item);
      return parsed.success && parsed.data.isCancelled !== true
        ? [mapGraphEvent(parsed.data, this.fallbackTimeZone())]
        : [];
    });
  }

  private async collectDelta(account: Account, firstUrl: string): Promise<GraphDeltaPage> {
    const items: Array<unknown> = [];
    let url: string | undefined = firstUrl;
    for (let page: number = 0; url !== undefined && page < maximumPages; page++) {
      const response: HttpResponse = await this.send(account, 'GET', url);
      const parsed: GraphPageDto = graphPageDtoSchema.parse(this.json(response));
      items.push(...parsed.value);
      const delta: string | undefined = parsed['@odata.deltaLink'] ?? undefined;
      if (delta !== undefined) {
        // Kept only when it points back to Graph: the token must never go anywhere else.
        return { items, deltaLink: delta.startsWith(`${base}/`) ? delta : undefined };
      }
      const next: string | undefined = parsed['@odata.nextLink'] ?? undefined;
      url = next?.startsWith(`${base}/`) === true ? next : undefined;
    }
    // More pages than Orbit reads in one sync, or no link: no delta link, so the next sync starts over.
    return { items };
  }

  private async fetchView(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const query: URLSearchParams = new URLSearchParams({
      startDateTime: formatInstant(window.start),
      endDateTime: formatInstant(window.end),
      $top: '250',
      $select: eventFields,
    });
    const items: ReadonlyArray<unknown> = await this.collect(
      account,
      `${base}/me/calendars/${encodeURIComponent(calendar.remoteId ?? '')}/calendarView?${query.toString()}`,
    );
    const events: Array<RemoteEvent> = [];
    for (const item of items) {
      const parsed: ZodSafeParseResult<GraphEventDto> = graphEventDtoSchema.safeParse(item);
      if (parsed.success && parsed.data.isCancelled !== true) {
        events.push(mapGraphEvent(parsed.data, this.fallbackTimeZone()));
      }
    }
    return { isUnchanged: false, events };
  }

  public async save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult> {
    const targetsSeries: boolean = write.scope === EditScope.Series && write.seriesRemoteId !== undefined;
    if (write.remoteId === undefined) {
      const response: HttpResponse = await this.send(
        account,
        'POST',
        `${base}/me/calendars/${encodeURIComponent(calendar.remoteId ?? '')}/events`,
        this.withVideoCall(
          graphEventBody(
            write.event,
            write.event.recurrence === undefined ? undefined : { rule: write.event.recurrence },
          ),
          write,
        ),
      );
      return this.writeResult(response);
    }
    if (write.event.isInvitation) {
      // An attendee may only change their own reminder; everything else belongs to the organiser.
      const response: HttpResponse = await this.send(
        account,
        'PATCH',
        `${base}/me/events/${encodeURIComponent(write.remoteId)}`,
        {
          isReminderOn: write.event.reminderMinutes !== undefined,
          reminderMinutesBeforeStart: write.event.reminderMinutes ?? 0,
        },
        write.etag,
      );
      return this.writeResult(response);
    }
    if (!targetsSeries) {
      const response: HttpResponse = await this.send(
        account,
        'PATCH',
        `${base}/me/events/${encodeURIComponent(write.remoteId)}`,
        // One occurrence has no repeat of its own; a single event's is sent only when it changed,
        // and only the parts the user changed go, so what Orbit doesn't show is kept.
        this.withVideoCall(
          onlyChangedFields(
            graphEventBody(write.event, write.event.isSeriesInstance ? undefined : write.repeat),
            graphKeys,
            write.fields,
          ),
          write,
        ),
        write.etag,
      );
      return this.writeResult(response);
    }
    // A change to the whole series moves the series by as much as this occurrence moved.
    const seriesId: string = write.seriesRemoteId ?? '';
    const master: GraphEventDto = await this.getEvent(account, seriesId);
    const masterData: IcsEventData = mapGraphEvent(master, write.event.timeZone).data;
    const originalStart: number | undefined = parseInstant(write.originalStart ?? '');
    const newStart: number | undefined = parseInstant(write.event.start);
    const masterStart: number | undefined = parseInstant(masterData.start);
    const isMoved: boolean =
      !write.event.isAllDay && originalStart !== undefined && newStart !== undefined && masterStart !== undefined;
    const start: number = (masterStart ?? 0) + (newStart ?? 0) - (originalStart ?? 0);
    const end: number = start + (parseInstant(write.event.end) ?? newStart ?? 0) - (newStart ?? 0);
    // The repeat, when it changed, is written from the series' own first start.
    const body: Record<string, unknown> = onlyChangedFields(
      graphEventBody(
        isMoved
          ? { ...write.event, start: formatInstant(start), end: formatInstant(end) }
          : { ...write.event, start: masterData.start, end: masterData.end },
        write.repeat,
      ),
      graphKeys,
      write.fields,
    );
    if (!isMoved) {
      delete body['start'];
      delete body['end'];
    }
    await this.send(
      account,
      'PATCH',
      `${base}/me/events/${encodeURIComponent(seriesId)}`,
      this.withVideoCall(body, write),
    );
    // Every occurrence changes with the series; the next sync brings their new versions. The
    // occurrence keeps its own id: the series' is not its.
    return { remoteId: write.remoteId, etag: undefined };
  }

  public async delete(account: Account, _calendar: CalendarRecord, target: RemoteDelete): Promise<void> {
    const id: string =
      target.scope === EditScope.Series && target.seriesRemoteId !== undefined
        ? target.seriesRemoteId
        : target.remoteId;
    await this.send(
      account,
      'DELETE',
      `${base}/me/events/${encodeURIComponent(id)}`,
      undefined,
      target.scope === EditScope.Series ? undefined : target.etag,
    );
  }

  public async fetchSeriesRule(
    account: Account,
    _calendar: CalendarRecord,
    seriesRemoteId: string,
  ): Promise<RecurrenceRule | undefined> {
    const { master, recurrence } = await this.getSeries(account, seriesRemoteId);
    return recurrence === undefined
      ? undefined
      : graphRecurrenceRuleOf(recurrence, master.isAllDay === true, this.zoneOf(master));
  }

  public async endSeries(account: Account, _calendar: CalendarRecord, end: RemoteSeriesEnd): Promise<void> {
    const { master, recurrence } = await this.getSeries(account, end.seriesRemoteId);
    if (recurrence === undefined) {
      return;
    }
    const zone: string = this.zoneOf(master);
    const before: CivilDate =
      parseInstant(end.before) === undefined
        ? (parseCivilDate(end.before) ?? civilDateOf(0, 'UTC'))
        : civilDateOf(parseInstant(end.before) ?? 0, zone);
    // Graph ends a series on a day, the last one an occurrence may fall on.
    await this.send(account, 'PATCH', `${base}/me/events/${encodeURIComponent(end.seriesRemoteId)}`, {
      recurrence: {
        pattern: recurrence.pattern,
        range: {
          ...recurrence.range,
          type: 'endDate',
          endDate: formatCivilDate(addDays(before, -1)),
          numberOfOccurrences: 0,
        },
      },
    });
  }

  /**
   * Asks Graph's `getSchedule` for people's free and busy times: those in the user's organisation,
   * and anyone who shares their calendar. Graph answers an error for everyone else.
   */
  public override async fetchSchedules(
    account: Account,
    emails: ReadonlyArray<string>,
    window: SyncWindow,
  ): Promise<ReadonlyArray<PersonSchedule>> {
    if (emails.length === 0) {
      return [];
    }
    const response: HttpResponse = await this.send(account, 'POST', `${base}/me/calendar/getSchedule`, {
      schedules: emails,
      startTime: { dateTime: formatInstant(window.start).replace(/Z$/, ''), timeZone: 'UTC' },
      endTime: { dateTime: formatInstant(window.end).replace(/Z$/, ''), timeZone: 'UTC' },
      availabilityViewInterval: 30,
    });
    const found: ReadonlyMap<string, PersonSchedule> = new Map<string, PersonSchedule>(
      graphSchedulesDtoSchema.parse(this.json(response)).map((dto: GraphScheduleDto): [string, PersonSchedule] => {
        const schedule: PersonSchedule = personScheduleOfGraph(dto);
        return [schedule.email, schedule];
      }),
    );
    return emails.map(
      (email: string): PersonSchedule =>
        found.get(email.toLowerCase()) ?? { email, status: ScheduleStatus.Unknown, busy: [] },
    );
  }

  public override async listAttachments(
    account: Account,
    _calendar: CalendarRecord,
    record: EventRecord,
  ): Promise<ReadonlyArray<EventAttachment>> {
    if (record.remoteId === undefined || record.event.hasAttachments !== true) {
      return [];
    }
    const response: HttpResponse = await this.send(
      account,
      'GET',
      `${base}/me/events/${encodeURIComponent(record.remoteId)}/attachments?$select=id,name,contentType,size,isInline`,
    );
    const parsed: GraphAttachmentPageDto = graphAttachmentPageDtoSchema.parse(this.json(response));
    // Pictures shown inside the notes are part of them, not files to open.
    return (parsed.value ?? [])
      .filter((item: GraphAttachmentDto): boolean => item.isInline !== true)
      .map((item: GraphAttachmentDto): EventAttachment => ({
        id: item.id,
        name: item.name ?? 'Attachment',
        contentType: item.contentType ?? '',
        size: item.size ?? 0,
      }));
  }

  public override async fetchAttachment(
    account: Account,
    _calendar: CalendarRecord,
    record: EventRecord,
    attachmentId: string,
  ): Promise<Uint8Array | undefined> {
    if (record.remoteId === undefined) {
      return undefined;
    }
    const response: HttpResponse = await this.send(
      account,
      'GET',
      `${base}/me/events/${encodeURIComponent(record.remoteId)}/attachments/${encodeURIComponent(attachmentId)}`,
    );
    const parsed: GraphAttachmentDto = graphAttachmentDtoSchema.parse(this.json(response));
    // Only a file is fetched: an Outlook item or a link to OneDrive has no bytes here.
    if (parsed['@odata.type'] !== '#microsoft.graph.fileAttachment' || typeof parsed.contentBytes !== 'string') {
      return undefined;
    }
    return Uint8Array.from(Buffer.from(parsed.contentBytes, 'base64'));
  }

  /**
   * Outlook's category list. It needs the mailbox settings permission, which accounts connected
   * before Orbit asked for it lack: those aren't asked at all, and a refusal (an organisation may
   * forbid it) is an outcome, never a reason to sign the account out.
   */
  public override async fetchCategories(account: Account): Promise<RemoteCategoryList> {
    if (!(await this.tokens.hasGrantedScope(account.id, mailboxSettingsScope))) {
      return { outcome: CategoryListOutcome.NotGranted, categories: [] };
    }
    const token: string = await this.tokens.getAccessToken(account.id, [mailboxSettingsScope]);
    const response: HttpResponse = await this.http.send({
      method: 'GET',
      url: `${base}/me/outlook/masterCategories?$select=displayName,color`,
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body: undefined,
    });
    if (response.status === 403) {
      return { outcome: CategoryListOutcome.Refused, categories: [] };
    }
    if (response.status < 200 || response.status >= 300) {
      throw new CalendarHttpError(`Microsoft answered ${String(response.status)} for the categories.`, response.status);
    }
    const page: GraphPageDto = graphPageDtoSchema.parse(this.json(response));
    return {
      outcome: CategoryListOutcome.Listed,
      categories: page.value.flatMap((item: unknown): ReadonlyArray<RemoteCategory> => {
        const parsed: ZodSafeParseResult<GraphCategoryDto> = graphCategoryDtoSchema.safeParse(item);
        return parsed.success ? [{ name: parsed.data.displayName, preset: parsed.data.color ?? 'none' }] : [];
      }),
    };
  }

  /**
   * Adds a file to an event or series: one under 3 MB in a single request, a larger one through an
   * upload session, a piece at a time, so it is never held whole.
   */
  public override async addAttachment(
    account: Account,
    _calendar: CalendarRecord,
    target: RemoteAttachmentTarget,
    file: OutgoingEventFile,
  ): Promise<void> {
    const attachments: string = `${base}/me/events/${encodeURIComponent(target.remoteId)}/attachments`;
    if (file.size < smallAttachment) {
      const bytes: Uint8Array = await file.read(0, file.size);
      if (bytes.byteLength !== file.size) {
        throw new EventFileError('The file to attach changed since it was added.');
      }
      await this.send(account, 'POST', attachments, {
        '@odata.type': '#microsoft.graph.fileAttachment',
        name: file.name,
        contentType: file.contentType,
        contentBytes: Buffer.from(bytes).toString('base64'),
      });
      return;
    }
    const session: HttpResponse = await this.send(account, 'POST', `${attachments}/createUploadSession`, {
      AttachmentItem: { attachmentType: 'file', name: file.name, size: file.size, contentType: file.contentType },
    });
    const uploadUrl: string = graphUploadSessionDtoSchema.parse(this.json(session)).uploadUrl;
    if (!isMicrosoftUploadAddress(uploadUrl)) {
      throw new CalendarHttpError('Microsoft gave an upload address Orbit doesn’t trust.', session.status);
    }
    for (let offset: number = 0; offset < file.size; offset += uploadChunk) {
      const bytes: Uint8Array = await file.read(offset, Math.min(uploadChunk, file.size - offset));
      if (bytes.byteLength === 0) {
        throw new EventFileError('The file to attach changed since it was added.');
      }
      // The address carries its own authorisation: the account's token never goes with the file.
      const response: HttpResponse = await this.http.send({
        method: 'PUT',
        url: uploadUrl,
        headers: {
          'Content-Type': 'application/octet-stream',
          'Content-Range': `bytes ${String(offset)}-${String(offset + bytes.byteLength - 1)}/${String(file.size)}`,
        },
        bytes,
      });
      if (response.status < 200 || response.status >= 300) {
        throw new CalendarHttpError(`Microsoft answered ${String(response.status)}.`, response.status);
      }
    }
  }

  /**
   * Removes a file. On a series reached from an occurrence the series' own copy is found by its id,
   * or failing that by its name and size; one already gone is left so.
   */
  public override async removeAttachment(
    account: Account,
    _calendar: CalendarRecord,
    target: RemoteAttachmentTarget,
    removal: QueuedRemoval,
  ): Promise<void> {
    const attachments: string = `${base}/me/events/${encodeURIComponent(target.remoteId)}/attachments`;
    let id: string | undefined = removal.id;
    if (target.isSeries) {
      const response: HttpResponse = await this.send(account, 'GET', `${attachments}?$select=id,name,size`);
      const listed: ReadonlyArray<GraphAttachmentDto> =
        graphAttachmentPageDtoSchema.parse(this.json(response)).value ?? [];
      id = (
        listed.find((item: GraphAttachmentDto): boolean => item.id === removal.id) ??
        listed.find((item: GraphAttachmentDto): boolean => item.name === removal.name && item.size === removal.size)
      )?.id;
    }
    if (id !== undefined) {
      await this.send(account, 'DELETE', `${attachments}/${encodeURIComponent(id)}`);
    }
  }

  public async respond(account: Account, _calendar: CalendarRecord, response: RemoteResponse): Promise<undefined> {
    const action: string = responseActions.get(response.response) ?? 'accept';
    const remoteId: string = response.record.remoteId ?? '';
    const body: Record<string, unknown> = { comment: response.comment ?? '', sendResponse: true };
    // Outlook takes a proposed time only with a tentative answer or a decline.
    if (
      response.proposedStart !== undefined &&
      response.proposedEnd !== undefined &&
      response.response !== InvitationResponse.Accept
    ) {
      body['proposedNewTime'] = {
        start: { dateTime: response.proposedStart.replace(/Z$/, ''), timeZone: 'UTC' },
        end: { dateTime: response.proposedEnd.replace(/Z$/, ''), timeZone: 'UTC' },
      };
    }
    await this.send(account, 'POST', `${base}/me/events/${encodeURIComponent(remoteId)}/${action}`, body);
    return undefined;
  }

  private async getSeries(account: Account, id: string): Promise<GraphSeries> {
    const response: HttpResponse = await this.send(
      account,
      'GET',
      `${base}/me/events/${encodeURIComponent(id)}?$select=${eventFields},recurrence`,
    );
    const body: unknown = this.json(response);
    const master: GraphEventDto = graphEventDtoSchema.parse(body);
    const recurrence: ZodSafeParseResult<GraphRecurrenceDto> = graphRecurrenceDtoSchema.safeParse(
      typeof body === 'object' && body !== null && 'recurrence' in body ? body.recurrence : undefined,
    );
    return { master, recurrence: recurrence.success ? recurrence.data : undefined };
  }

  private zoneOf(master: GraphEventDto): string {
    return ianaTimeZoneFor(master.originalStartTimeZone ?? undefined) ?? this.fallbackTimeZone();
  }

  private async getEvent(account: Account, id: string): Promise<GraphEventDto> {
    const response: HttpResponse = await this.send(
      account,
      'GET',
      `${base}/me/events/${encodeURIComponent(id)}?$select=${eventFields}`,
    );
    return graphEventDtoSchema.parse(this.json(response));
  }

  private writeResult(response: HttpResponse): RemoteWriteResult {
    const event: GraphEventDto = graphEventDtoSchema.parse(this.json(response));
    return {
      remoteId: event.id,
      etag: event['@odata.etag'] ?? undefined,
      onlineMeetingUrl: event.onlineMeeting?.joinUrl ?? undefined,
    };
  }

  /**
   * Asks Outlook to make a Teams meeting for the event. Personal Outlook.com accounts may make a
   * Skype one instead, or none; the link, whatever it is, arrives in the answer or the next sync.
   */
  private withVideoCall(body: Record<string, unknown>, write: RemoteWrite): Record<string, unknown> {
    return write.addVideoCall === true
      ? { ...body, isOnlineMeeting: true, onlineMeetingProvider: 'teamsForBusiness' }
      : body;
  }

  private async collect(account: Account, firstUrl: string): Promise<ReadonlyArray<unknown>> {
    const items: Array<unknown> = [];
    let url: string | undefined = firstUrl;
    for (let page: number = 0; url !== undefined && page < maximumPages; page++) {
      const response: HttpResponse = await this.send(account, 'GET', url);
      const parsed: GraphPageDto = graphPageDtoSchema.parse(this.json(response));
      items.push(...parsed.value);
      const next: string | undefined = parsed['@odata.nextLink'] ?? undefined;
      // Only follow links back to Graph itself: the token must never go anywhere else.
      url = next?.startsWith(`${base}/`) === true ? next : undefined;
    }
    return items;
  }

  private json(response: HttpResponse): unknown {
    try {
      return JSON.parse(response.body);
    } catch (error: unknown) {
      throw new CalendarHttpError('Microsoft sent an answer Orbit could not read.', response.status, { cause: error });
    }
  }

  private async send(
    account: Account,
    method: string,
    url: string,
    body?: Record<string, unknown>,
    etag?: string,
  ): Promise<HttpResponse> {
    const token: string = await this.tokens.getAccessToken(account.id, scopes);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
      Prefer: 'outlook.timezone="UTC", outlook.body-content-type="html", odata.maxpagesize=250',
    };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }
    if (etag !== undefined) {
      headers['If-Match'] = etag;
    }
    const response: HttpResponse = await this.http.send({
      method,
      url,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 412) {
      throw new CalendarConflictError('The event changed in Outlook since Orbit last fetched it.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new CalendarAuthError('Microsoft refused the sign-in. Sign in again in Settings › Accounts.');
    }
    if (response.status === 404 && method === 'DELETE') {
      return response;
    }
    if (response.status < 200 || response.status >= 300) {
      throw new CalendarHttpError(`Microsoft answered ${String(response.status)}.`, response.status);
    }
    return response;
  }
}
