import type { Account } from '@shared/accounts/account';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import { EditScope } from '@shared/calendar/models/edit-scope';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';
import { formatRecurrenceRule } from '@shared/calendar/recurrence/format-recurrence-rule';
import { parseRecurrenceRule } from '@shared/calendar/recurrence/parse-recurrence-rule';
import { isTimeZone } from '@shared/calendar/time/is-time-zone';
import { formatInstant } from '@shared/calendar/time/format-instant';
import { parseInstant } from '@shared/calendar/time/parse-instant';
import type { ZodSafeParseResult } from 'zod';

import type { AccessTokenSource } from '../../../accounts/access-token-source';
import { retryDelay } from '../../../net/retry-delay';
import { CalendarAuthError } from '../../http/calendar-auth-error';
import { CalendarConflictError } from '../../http/calendar-conflict-error';
import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpClient } from '../../http/http-client';
import type { HttpResponse } from '../../http/http-response';
import { onlyChangedFields } from '../../mapping/only-changed-fields';
import type { CalendarRecord } from '../../storage/calendar-record';
import { EventField } from '../../storage/event-field';
import { CalendarProvider } from '../calendar-provider';
import { nearestCalendarColor } from '../nearest-calendar-color';
import type { RemoteCalendar } from '../remote-calendar';
import type { RemoteDelete } from '../remote-delete';
import type { RemoteEvent } from '../remote-event';
import type { RemoteFetchResult } from '../remote-fetch-result';
import type { RemoteResponse } from '../remote-response';
import type { RemoteSearch } from '../remote-search';
import type { RemoteSeriesEnd } from '../remote-series-end';
import { endedBefore } from '../../series/ended-before';
import type { RemoteWrite } from '../remote-write';
import type { RemoteWriteResult } from '../remote-write-result';
import type { SyncWindow } from '../sync-window';
import type { GoogleAttendeeDto } from './google-attendee-dto';
import type { GoogleCalendarContext } from './google-calendar-context';
import type { GoogleCalendarListEntryDto } from './google-calendar-list-entry-dto';
import { googleCalendarListEntryDtoSchema } from './google-calendar-list-entry-dto-schema';
import type { GoogleErrorDto } from './google-error-dto';
import { googleErrorDtoSchema } from './google-error-dto-schema';
import type { GoogleErrorReasonDto } from './google-error-reason-dto';
import { googleEventBody } from './google-event-body';
import { googleJoinUrlOf } from './google-join-url-of';
import type { GoogleFreeBusyDto } from './google-free-busy-dto';
import { googleFreeBusyDtoSchema } from './google-free-busy-dto-schema';
import { personScheduleOfGoogle } from './person-schedule-of-google';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import { googleVideoCallRequest } from './google-video-call-request';
import type { GoogleEventDto } from './google-event-dto';
import { googleEventDtoSchema } from './google-event-dto-schema';
import type { GoogleEventsPageDto } from './google-events-page-dto';
import { googleEventsPageDtoSchema } from './google-events-page-dto-schema';
import type { GoogleListPageDto } from './google-list-page-dto';
import type { GoogleListing } from './google-listing';
import { googleListPageDtoSchema } from './google-list-page-dto-schema';
import { googleResponseStatusOf } from './google-response-status-of';
import type { GoogleSyncState } from './google-sync-state';
import { GoogleSyncTokenExpiredError } from './google-sync-token-expired-error';
import { isMappableGoogleEvent } from './is-mappable-google-event';
import { mapGoogleEvent } from './map-google-event';
import { readGoogleSyncState } from './read-google-sync-state';
import { writeGoogleSyncState } from './write-google-sync-state';

const base: string = 'https://www.googleapis.com/calendar/v3';
/**
 * The narrowest scopes that cover what Orbit does: listing the user's calendars
 * (`calendarList.list` takes `calendar.calendarlist.readonly`) and reading and changing events
 * (`calendar.events`). Orbit never changes the calendar list or calendars' own settings.
 */
const scopes: ReadonlyArray<string> = [
  'https://www.googleapis.com/auth/calendar.calendarlist.readonly',
  'https://www.googleapis.com/auth/calendar.events',
];
const maximumPages: number = 50;
const maximumRetries: number = 2;
/** The window is fetched whole at least daily, so occurrences entering it at its far end arrive. */
const fullSyncInterval: number = 24 * 60 * 60_000;
/** Where each part of an event goes in Google's event body. */
const googleKeys: ReadonlyMap<EventField, ReadonlyArray<string>> = new Map<EventField, ReadonlyArray<string>>([
  [EventField.Title, ['summary']],
  [EventField.Notes, ['description']],
  [EventField.Location, ['location']],
  [EventField.Times, ['start', 'end']],
  [EventField.Attendees, ['attendees']],
  [EventField.Reminder, ['reminders']],
  [EventField.ShowAs, ['transparency']],
  [EventField.Privacy, ['visibility']],
  [EventField.Color, ['colorId']],
]);
const writableRoles: ReadonlySet<string> = new Set<string>(['owner', 'writer']);
const rateLimitReasons: ReadonlySet<string> = new Set<string>(['rateLimitExceeded', 'userRateLimitExceeded']);

function eventsOf(calendar: CalendarRecord): string {
  return `${base}/calendars/${encodeURIComponent(calendar.remoteId ?? '')}/events`;
}

/**
 * Google calendars through the Google Calendar API v3, with the access token mail's Google sign-in
 * provides. Repeating events are expanded by Google (`singleEvents=true`), so each occurrence
 * arrives as its own event with the series' id beside it, as with Graph. The window is fetched whole
 * once a day; between, only what changed since Google's sync token (a 410 starts over). Changes are
 * sent with the event's ETag (`If-Match`), so a newer copy is never overwritten.
 */
export class GoogleCalendarProvider extends CalendarProvider {
  public readonly source: CalendarSourceKind = CalendarSourceKind.Google;

  public constructor(
    private readonly http: HttpClient,
    private readonly tokens: AccessTokenSource,
    private readonly fallbackTimeZone: () => string,
    private readonly sleep: (milliseconds: number) => Promise<void>,
    private readonly now: () => number,
  ) {
    super();
  }

  public async listCalendars(account: Account): Promise<ReadonlyArray<RemoteCalendar>> {
    const calendars: Array<RemoteCalendar> = [];
    let pageToken: string | undefined;
    for (let page: number = 0; page < maximumPages; page++) {
      const query: URLSearchParams = new URLSearchParams({ maxResults: '250' });
      if (pageToken !== undefined) {
        query.set('pageToken', pageToken);
      }
      const response: HttpResponse = await this.send(
        account,
        'GET',
        `${base}/users/me/calendarList?${query.toString()}`,
      );
      const parsed: GoogleListPageDto = googleListPageDtoSchema.parse(this.json(response));
      for (const item of parsed.items ?? []) {
        const entry: ZodSafeParseResult<GoogleCalendarListEntryDto> = googleCalendarListEntryDtoSchema.safeParse(item);
        // A free/busy-only calendar has no events to show.
        if (entry.success && entry.data.deleted !== true && entry.data.accessRole !== 'freeBusyReader') {
          calendars.push({
            remoteId: entry.data.id,
            name: entry.data.summaryOverride ?? entry.data.summary ?? 'Calendar',
            color: nearestCalendarColor(entry.data.backgroundColor ?? undefined),
            isReadOnly: !writableRoles.has(entry.data.accessRole ?? ''),
          });
        }
      }
      pageToken = parsed.nextPageToken ?? undefined;
      if (pageToken === undefined) {
        break;
      }
    }
    return calendars;
  }

  public async fetchEvents(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const state: GoogleSyncState | undefined = readGoogleSyncState(calendar.syncToken);
    if (
      state !== undefined &&
      calendar.lastSyncedAt !== undefined &&
      this.now() - state.fullSyncAt < fullSyncInterval
    ) {
      try {
        return await this.fetchChanges(account, calendar, window, state);
      } catch (error: unknown) {
        if (!(error instanceof GoogleSyncTokenExpiredError)) {
          throw error;
        }
      }
    }
    return this.fetchWindow(account, calendar, window);
  }

  public async fetchRange(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    return { ...(await this.fetchWindow(account, calendar, window)), syncToken: undefined };
  }

  /**
   * Google's own search (`q`), over each span with series expanded, earliest first (Google sorts
   * no other way). Google matches whole words in the title, notes, place and people.
   */
  public override async searchEvents(
    account: Account,
    calendar: CalendarRecord,
    search: RemoteSearch,
  ): Promise<ReadonlyArray<RemoteEvent>> {
    if (search.words.length === 0) {
      return [];
    }
    const listings: ReadonlyArray<GoogleListing> = await Promise.all(
      search.spans.map(async (span: SyncWindow): Promise<GoogleListing> =>
        this.list(
          account,
          calendar,
          {
            q: search.words.join(' '),
            singleEvents: 'true',
            orderBy: 'startTime',
            timeMin: formatInstant(span.start),
            timeMax: formatInstant(span.end),
            maxResults: String(search.limit),
          },
          1,
        ),
      ),
    );
    return listings.flatMap((listing: GoogleListing): ReadonlyArray<RemoteEvent> =>
      listing.items
        .filter(isMappableGoogleEvent)
        .map((item: GoogleEventDto): RemoteEvent => mapGoogleEvent(item, listing.context, this.fallbackTimeZone())),
    );
  }

  public async save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult> {
    if (write.remoteId === undefined) {
      const response: HttpResponse = await this.send(
        account,
        'POST',
        `${eventsOf(calendar)}?${this.changeQuery(write)}`,
        this.withVideoCall(
          googleEventBody(
            write.event,
            write.event.recurrence === undefined ? undefined : { rule: write.event.recurrence },
          ),
          write,
        ),
      );
      return this.writeResult(response);
    }
    const url: string = `${eventsOf(calendar)}/${encodeURIComponent(write.remoteId)}`;
    if (write.event.isInvitation) {
      // A guest may only change their own reminders; everything else belongs to the organiser.
      const response: HttpResponse = await this.send(
        account,
        'PATCH',
        url,
        { reminders: googleEventBody(write.event, undefined)['reminders'] },
        write.etag,
      );
      return this.writeResult(response);
    }
    const targetsSeries: boolean = write.scope === EditScope.Series && write.seriesRemoteId !== undefined;
    if (!targetsSeries) {
      const current: GoogleEventDto = await this.getEvent(account, calendar, write.remoteId);
      const response: HttpResponse = await this.send(
        account,
        'PATCH',
        `${url}?${this.changeQuery(write)}`,
        // One occurrence has no repeat of its own; a single event's is sent only when it changed,
        // and only the parts the user changed go, so what Orbit doesn't show (formatted notes,
        // colours, other reminders) is kept.
        this.withVideoCall(
          onlyChangedFields(
            googleEventBody(
              write.event,
              write.event.isSeriesInstance ? undefined : write.repeat,
              current.attendees ?? [],
              current.reminders?.overrides ?? [],
            ),
            googleKeys,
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
    const master: GoogleEventDto = await this.getEvent(account, calendar, seriesId);
    const body: Record<string, unknown> = onlyChangedFields(
      googleEventBody(write.event, write.repeat, master.attendees ?? [], master.reminders?.overrides ?? []),
      googleKeys,
      write.fields,
    );
    const originalStart: number | undefined = parseInstant(write.originalStart ?? '');
    const newStart: number | undefined = parseInstant(write.event.start);
    const masterStart: number | undefined = parseInstant(master.start?.dateTime ?? '');
    if (!write.event.isAllDay && originalStart !== undefined && newStart !== undefined && masterStart !== undefined) {
      const start: number = masterStart + newStart - originalStart;
      const end: number = start + (parseInstant(write.event.end) ?? newStart) - newStart;
      body['start'] = { dateTime: formatInstant(start), timeZone: write.event.timeZone };
      body['end'] = { dateTime: formatInstant(end), timeZone: write.event.timeZone };
    } else {
      delete body['start'];
      delete body['end'];
    }
    await this.send(
      account,
      'PATCH',
      `${eventsOf(calendar)}/${encodeURIComponent(seriesId)}?${this.changeQuery(write)}`,
      this.withVideoCall(body, write),
      master.etag ?? undefined,
    );
    // Every occurrence changes with the series; the next sync brings their new versions.
    return { remoteId: write.remoteId, etag: undefined };
  }

  public async delete(account: Account, calendar: CalendarRecord, target: RemoteDelete): Promise<void> {
    const isSeries: boolean = target.scope === EditScope.Series && target.seriesRemoteId !== undefined;
    const id: string = isSeries ? (target.seriesRemoteId ?? '') : target.remoteId;
    await this.send(
      account,
      'DELETE',
      `${eventsOf(calendar)}/${encodeURIComponent(id)}?sendUpdates=${target.notifyAttendees === false ? 'none' : 'all'}`,
      undefined,
      isSeries ? undefined : target.etag,
    );
  }

  public async fetchSeriesRule(
    account: Account,
    calendar: CalendarRecord,
    seriesRemoteId: string,
  ): Promise<RecurrenceRule | undefined> {
    const master: GoogleEventDto = await this.getEvent(account, calendar, seriesRemoteId);
    const line: string | undefined = (master.recurrence ?? []).find((item: string): boolean => /^RRULE:/i.test(item));
    const zone: string = master.start?.timeZone ?? this.fallbackTimeZone();
    return line === undefined
      ? undefined
      : parseRecurrenceRule(line.slice(6), typeof master.start?.date === 'string', isTimeZone(zone) ? zone : 'UTC');
  }

  public async endSeries(account: Account, calendar: CalendarRecord, end: RemoteSeriesEnd): Promise<void> {
    const master: GoogleEventDto = await this.getEvent(account, calendar, end.seriesRemoteId);
    const isAllDay: boolean = typeof master.start?.date === 'string';
    const zone: string = master.start?.timeZone ?? this.fallbackTimeZone();
    const lines: ReadonlyArray<string> = master.recurrence ?? [];
    const recurrence: ReadonlyArray<string> = lines.map((line: string): string => {
      const rule: RecurrenceRule | undefined = /^RRULE:/i.test(line)
        ? parseRecurrenceRule(line.slice(6), isAllDay, isTimeZone(zone) ? zone : 'UTC')
        : undefined;
      return rule === undefined ? line : `RRULE:${formatRecurrenceRule(endedBefore(rule, end.before))}`;
    });
    await this.send(
      account,
      'PATCH',
      `${eventsOf(calendar)}/${encodeURIComponent(end.seriesRemoteId)}?sendUpdates=all`,
      { recurrence },
      master.etag ?? undefined,
    );
  }

  public async respond(account: Account, calendar: CalendarRecord, response: RemoteResponse): Promise<undefined> {
    // An answer to one occurrence of a series answers the series, as Google's own apps offer first.
    const id: string = response.record.seriesRemoteId ?? response.record.remoteId ?? '';
    const event: GoogleEventDto = await this.getEvent(account, calendar, id);
    const own: ReadonlySet<string> = new Set<string>(
      response.ownEmails.map((email: string): string => email.toLowerCase()),
    );
    const attendees: ReadonlyArray<GoogleAttendeeDto> = event.attendees ?? [];
    const isMe: (attendee: GoogleAttendeeDto) => boolean = (attendee: GoogleAttendeeDto): boolean =>
      attendee.self === true || own.has((attendee.email ?? '').toLowerCase());
    if (!attendees.some(isMe)) {
      throw new CalendarHttpError('You are not among this event’s guests in Google Calendar.', 400);
    }
    const status: string = googleResponseStatusOf(response.response);
    await this.send(
      account,
      'PATCH',
      `${eventsOf(calendar)}/${encodeURIComponent(id)}?sendUpdates=all`,
      {
        attendees: attendees.map((attendee: GoogleAttendeeDto): GoogleAttendeeDto =>
          isMe(attendee)
            ? {
                ...attendee,
                responseStatus: status,
                ...(response.comment === undefined ? {} : { comment: response.comment }),
              }
            : attendee,
        ),
      },
      event.etag ?? undefined,
    );
    return undefined;
  }

  private async fetchWindow(
    account: Account,
    calendar: CalendarRecord,
    window: SyncWindow,
  ): Promise<RemoteFetchResult> {
    const listing: GoogleListing = await this.list(account, calendar, {
      singleEvents: 'true',
      timeMin: formatInstant(window.start),
      timeMax: formatInstant(window.end),
    });
    const events: ReadonlyArray<RemoteEvent> = listing.items
      .filter(isMappableGoogleEvent)
      .map((item: GoogleEventDto): RemoteEvent => mapGoogleEvent(item, listing.context, this.fallbackTimeZone()));
    return {
      isUnchanged: false,
      events,
      syncToken:
        listing.syncToken === undefined
          ? undefined
          : writeGoogleSyncState({ fullSyncAt: this.now(), token: listing.syncToken }),
    };
  }

  private async fetchChanges(
    account: Account,
    calendar: CalendarRecord,
    window: SyncWindow,
    state: GoogleSyncState,
  ): Promise<RemoteFetchResult> {
    const listing: GoogleListing = await this.list(account, calendar, { singleEvents: 'true', syncToken: state.token });
    const events: Array<RemoteEvent> = [];
    const removed: Array<string> = [];
    for (const item of listing.items) {
      if (!isMappableGoogleEvent(item)) {
        removed.push(item.id);
        continue;
      }
      const event: RemoteEvent = mapGoogleEvent(item, listing.context, this.fallbackTimeZone());
      const start: number = Date.parse(event.data.start);
      const end: number = Date.parse(event.data.end);
      // A change is reported wherever the event now is; one moved out of the window leaves the cache.
      if (start < window.end && end > window.start) {
        events.push(event);
      } else {
        removed.push(item.id);
      }
    }
    return {
      isUnchanged: listing.items.length === 0,
      isIncremental: true,
      events,
      removedRemoteIds: removed,
      syncToken: writeGoogleSyncState({ fullSyncAt: state.fullSyncAt, token: listing.syncToken ?? state.token }),
    };
  }

  private async list(
    account: Account,
    calendar: CalendarRecord,
    parameters: Readonly<Record<string, string>>,
    pages: number = maximumPages,
  ): Promise<GoogleListing> {
    const items: Array<GoogleEventDto> = [];
    let context: GoogleCalendarContext = { timeZone: '', defaultReminders: [] };
    let pageToken: string | undefined;
    for (let page: number = 0; page < pages; page++) {
      const query: URLSearchParams = new URLSearchParams({ maxResults: '2500', ...parameters });
      if (pageToken !== undefined) {
        query.set('pageToken', pageToken);
      }
      const response: HttpResponse = await this.send(account, 'GET', `${eventsOf(calendar)}?${query.toString()}`);
      const parsed: GoogleEventsPageDto = googleEventsPageDtoSchema.parse(this.json(response));
      if (page === 0) {
        context = { timeZone: parsed.timeZone ?? '', defaultReminders: parsed.defaultReminders ?? [] };
      }
      for (const item of parsed.items ?? []) {
        const event: ZodSafeParseResult<GoogleEventDto> = googleEventDtoSchema.safeParse(item);
        if (event.success) {
          items.push(event.data);
        }
      }
      pageToken = parsed.nextPageToken ?? undefined;
      if (pageToken === undefined) {
        return { items, context, syncToken: parsed.nextSyncToken ?? undefined };
      }
    }
    // More pages than Orbit reads in one sync: no sync token, so the next sync starts over whole.
    return { items, context, syncToken: undefined };
  }

  private async getEvent(account: Account, calendar: CalendarRecord, id: string): Promise<GoogleEventDto> {
    const response: HttpResponse = await this.send(account, 'GET', `${eventsOf(calendar)}/${encodeURIComponent(id)}`);
    return googleEventDtoSchema.parse(this.json(response));
  }

  /**
   * Asks Google's `freeBusy` for people's busy times: those in the user's Workspace, and anyone
   * whose calendar is shared with them. Google gives no working hours.
   */
  public override async fetchSchedules(
    account: Account,
    emails: ReadonlyArray<string>,
    window: SyncWindow,
  ): Promise<ReadonlyArray<PersonSchedule>> {
    if (emails.length === 0) {
      return [];
    }
    const response: HttpResponse = await this.send(account, 'POST', `${base}/freeBusy`, {
      timeMin: formatInstant(window.start),
      timeMax: formatInstant(window.end),
      items: emails.map((email: string): Readonly<Record<string, string>> => ({ id: email })),
    });
    const calendars: Readonly<Record<string, GoogleFreeBusyDto>> = googleFreeBusyDtoSchema.parse(this.json(response));
    const byAddress: ReadonlyMap<string, GoogleFreeBusyDto> = new Map<string, GoogleFreeBusyDto>(
      Object.entries(calendars).map(([id, dto]: [string, GoogleFreeBusyDto]): [string, GoogleFreeBusyDto] => [
        id.toLowerCase(),
        dto,
      ]),
    );
    return emails.map((email: string): PersonSchedule =>
      personScheduleOfGoogle(email, byAddress.get(email.toLowerCase())),
    );
  }

  private writeResult(response: HttpResponse): RemoteWriteResult {
    const event: GoogleEventDto = googleEventDtoSchema.parse(this.json(response));
    return { remoteId: event.id, etag: event.etag ?? undefined, onlineMeetingUrl: googleJoinUrlOf(event) };
  }

  /** Whether Google tells the guests, and whether it reads a request for a Meet call. */
  private changeQuery(write: RemoteWrite): string {
    const query: URLSearchParams = new URLSearchParams({
      sendUpdates: write.notifyAttendees === false ? 'none' : 'all',
    });
    if (write.addVideoCall === true) {
      query.set('conferenceDataVersion', '1');
    }
    return query.toString();
  }

  private withVideoCall(body: Record<string, unknown>, write: RemoteWrite): Record<string, unknown> {
    return write.addVideoCall === true
      ? { ...body, conferenceData: googleVideoCallRequest(`orbit-${write.event.id}-${String(this.now())}`) }
      : body;
  }

  private json(response: HttpResponse): unknown {
    try {
      return JSON.parse(response.body);
    } catch (error: unknown) {
      throw new CalendarHttpError('Google sent an answer Orbit could not read.', response.status, { cause: error });
    }
  }

  private reasonsOf(response: HttpResponse): ReadonlyArray<string> {
    let body: unknown;
    try {
      body = JSON.parse(response.body);
    } catch {
      return [];
    }
    const parsed: ZodSafeParseResult<GoogleErrorDto> = googleErrorDtoSchema.safeParse(body);
    return parsed.success
      ? (parsed.data.error?.errors ?? []).flatMap((item: GoogleErrorReasonDto): ReadonlyArray<string> =>
          typeof item.reason === 'string' ? [item.reason] : [],
        )
      : [];
  }

  private async send(
    account: Account,
    method: string,
    url: string,
    body?: Record<string, unknown>,
    etag?: string,
  ): Promise<HttpResponse> {
    for (let attempt: number = 0; ; attempt++) {
      const token: string = await this.tokens.getAccessToken(account.id, scopes);
      const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Accept: 'application/json' };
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
      if (response.status >= 200 && response.status < 300) {
        return response;
      }
      const reasons: ReadonlyArray<string> = this.reasonsOf(response);
      // Google reports some throttling as 403 rather than 429; it is waited out the same way.
      if (response.status === 403 && reasons.some((reason: string): boolean => rateLimitReasons.has(reason))) {
        const wait: number | undefined =
          attempt < maximumRetries ? retryDelay(429, response.headers['retry-after'], attempt, this.now()) : undefined;
        if (wait !== undefined) {
          await this.sleep(wait);
          continue;
        }
        throw new CalendarHttpError('Google Calendar is busy. Orbit tries again on its next sync.', 429);
      }
      this.refuse(response, method, url, reasons);
      return response;
    }
  }

  /** Throws the error a failed answer means; returns for a delete of an event already gone. */
  private refuse(response: HttpResponse, method: string, url: string, reasons: ReadonlyArray<string>): void {
    const { status } = response;
    if (method === 'DELETE' && (status === 404 || status === 410)) {
      return;
    }
    if (status === 410 && url.includes('syncToken=')) {
      throw new GoogleSyncTokenExpiredError();
    }
    if (status === 412) {
      throw new CalendarConflictError('The event changed in Google Calendar since Orbit last fetched it.');
    }
    if (status === 401) {
      throw new CalendarAuthError('Google refused the sign-in. Sign in again in Settings › Accounts.');
    }
    if (status === 403 && reasons.includes('accessNotConfigured')) {
      throw new CalendarAuthError(
        'The Google Calendar API is off for your Google Cloud project. Turn it on under APIs & Services › Library, then sync again.',
      );
    }
    if (status === 403 && reasons.some((reason: string): boolean => /insufficient/i.test(reason))) {
      throw new CalendarAuthError(
        'Google has not allowed Orbit to use your calendars. Sign in again in Settings › Accounts and allow calendar access.',
      );
    }
    if (status === 403) {
      throw new CalendarHttpError('Google Calendar does not allow that change.', status);
    }
    throw new CalendarHttpError(`Google Calendar answered ${String(status)}.`, status);
  }
}
