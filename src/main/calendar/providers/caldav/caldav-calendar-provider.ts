import type { Account } from '@shared/accounts/account';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { ResponseStatus } from '@shared/calendar/models/response-status';
import { responseStatusOfInvitation } from '@shared/calendar/models/response-status-of-invitation';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import type { IcsEventWrite } from '@shared/calendar/ical/ics-event-write';
import type { IcsProperty } from '@shared/calendar/ical/ics-property';
import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';

import type { AccountDirectory } from '../../../accounts/account-directory';
import { iCloudCalDavEndpoint } from '../../../accounts/icloud/icloud-caldav-endpoint';
import type { CalDavEndpoint } from '../../../accounts/icloud/caldav-endpoint';
import { mayReceiveICloudPassword } from '../../../accounts/icloud/may-receive-icloud-password';
import { CalendarAuthError } from '../../http/calendar-auth-error';
import { CalendarConflictError } from '../../http/calendar-conflict-error';
import { CalendarHttpError } from '../../http/calendar-http-error';
import type { HttpClient } from '../../http/http-client';
import type { HttpResponse } from '../../http/http-response';
import { toIcsEventData } from '../../mapping/to-ics-event-data';
import type { CalendarRecord } from '../../storage/calendar-record';
import type { EventRecord } from '../../storage/event-record';
import type { IdSource } from '../../support/id-source';
import { CalendarProvider } from '../calendar-provider';
import { nearestCalendarColor } from '../nearest-calendar-color';
import type { RemoteCalendar } from '../remote-calendar';
import type { RemoteDelete } from '../remote-delete';
import type { RemoteEvent } from '../remote-event';
import type { RemoteFetchResult } from '../remote-fetch-result';
import type { RemoteResponse } from '../remote-response';
import type { RemoteWrite } from '../remote-write';
import type { RemoteWriteResult } from '../remote-write-result';
import type { SyncWindow } from '../sync-window';
import { DavNamespace } from '../../../net/xml/dav-namespace';
import { parseXml } from '../../../net/xml/parse-xml';
import { XmlParseError } from '../../../net/xml/xml-parse-error';
import { calendarMultigetBody } from './calendar-multiget-body';
import { calendarQueryBody } from './calendar-query-body';
import type { CalDavSyncState } from './caldav-sync-state';
import { readCalDavSyncState } from './read-caldav-sync-state';
import { syncCollectionBody } from './sync-collection-body';
import { writeCalDavSyncState } from './write-caldav-sync-state';
import type { CalDavResourceDto } from './caldav-resource-dto';
import { CalDavRequest } from './caldav-requests';
import type { Multistatus } from './multistatus';
import { readMultistatus } from './read-multistatus';

const maximumRedirects: number = 5;
/** Objects fetched in one calendar-multiget. */
const multigetSize: number = 50;

/**
 * iCloud calendars (and any CalDAV server) with an app-specific password. Discovery follows RFC
 * 6764: the principal, then its calendar home, then the calendars in it. A series and its changed
 * occurrences are one object on the server, written back whole with its ETag so a newer copy is
 * never overwritten.
 */
export class CalDavCalendarProvider extends CalendarProvider {
  public readonly source: CalendarSourceKind = CalendarSourceKind.ICloud;

  public constructor(
    private readonly http: HttpClient,
    private readonly accounts: AccountDirectory,
    private readonly ids: IdSource,
    private readonly fallbackTimeZone: () => string,
    private readonly endpoint: CalDavEndpoint = iCloudCalDavEndpoint,
  ) {
    super();
  }

  private get serverUrl(): string {
    return this.endpoint.url;
  }

  public async listCalendars(account: Account): Promise<ReadonlyArray<RemoteCalendar>> {
    let root: Multistatus = await this.propfind(account, this.serverUrl, 0, CalDavRequest.CurrentUserPrincipal);
    if (root.resources[0]?.principalHref === undefined) {
      // A server that does not answer at its root is found through its well-known address
      // (RFC 6764 section 5), which redirects to the CalDAV service.
      root = await this.propfind(
        account,
        new URL('/.well-known/caldav', this.serverUrl).toString(),
        0,
        CalDavRequest.CurrentUserPrincipal,
      );
    }
    const principal: CalDavResourceDto | undefined = root.resources[0];
    if (principal?.principalHref === undefined) {
      throw new CalendarHttpError('The server did not say who the account is.', 404);
    }
    // Relative addresses are resolved against where the answer came from, after any redirect.
    const principalUrl: string = new URL(principal.principalHref, root.url).toString();
    const homeResult: Multistatus = await this.propfind(account, principalUrl, 0, CalDavRequest.CalendarHome);
    const home: string | undefined = homeResult.resources[0]?.calendarHomeHref;
    if (home === undefined) {
      throw new CalendarHttpError('The server did not say where the calendars are.', 404);
    }
    const homeUrl: string = new URL(home, homeResult.url).toString();
    const calendars: Multistatus = await this.propfind(account, homeUrl, 1, CalDavRequest.Calendars);
    return calendars.resources
      .filter((resource: CalDavResourceDto): boolean => resource.isCalendar && resource.supportsEvents)
      .map((resource: CalDavResourceDto): RemoteCalendar => ({
        remoteId: new URL(resource.href, calendars.url).toString(),
        name: resource.displayName ?? 'Calendar',
        color: nearestCalendarColor(resource.color),
        isReadOnly: !resource.canWrite,
        syncToken: resource.ctag,
      }));
  }

  /**
   * The calendar's events: nothing when its collection tag hasn't changed; otherwise only the
   * objects changed or deleted since the last sync token (RFC 6578 sync-collection), fetched with
   * calendar-multiget; and the whole window when the server has no sync token or no longer honours
   * it.
   */
  public async fetchEvents(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const url: string = calendar.remoteId ?? '';
    const state: CalDavSyncState = readCalDavSyncState(calendar.syncToken);
    const tags: CalDavResourceDto | undefined = (await this.propfind(account, url, 0, CalDavRequest.CollectionTag))
      .resources[0];
    const ctag: string | undefined = tags?.ctag;
    if (ctag !== undefined && ctag === state.ctag && calendar.lastSyncedAt !== undefined) {
      return { isUnchanged: true, events: [], syncToken: writeCalDavSyncState(state) };
    }
    if (state.token !== undefined && calendar.lastSyncedAt !== undefined) {
      try {
        return await this.fetchChanges(account, url, state.token, ctag);
      } catch (error: unknown) {
        // A server without sync-collection, or one that no longer knows the token, is read whole.
        if (!(error instanceof CalendarHttpError) && !(error instanceof XmlParseError)) {
          throw error;
        }
      }
    }
    return {
      ...(await this.fetchRange(account, calendar, window)),
      syncToken: writeCalDavSyncState({ ctag, token: tags?.syncToken }),
    };
  }

  private async fetchChanges(
    account: Account,
    url: string,
    token: string,
    ctag: string | undefined,
  ): Promise<RemoteFetchResult> {
    const response: HttpResponse = await this.request(account, 'REPORT', url, syncCollectionBody(token), {});
    const next: string | undefined = parseXml(response.body).textOf(DavNamespace.Dav, 'sync-token')?.trim();
    const resources: ReadonlyArray<CalDavResourceDto> = readMultistatus(response.body);
    const removed: ReadonlyArray<string> = resources
      .filter((resource: CalDavResourceDto): boolean => resource.status === 404)
      .map((resource: CalDavResourceDto): string => new URL(resource.href, url).toString());
    const changed: ReadonlyArray<string> = resources
      .filter((resource: CalDavResourceDto): boolean => resource.status !== 404 && resource.href.endsWith('.ics'))
      .map((resource: CalDavResourceDto): string => resource.href);
    const events: Array<RemoteEvent> = [];
    for (let index: number = 0; index < changed.length; index += multigetSize) {
      const fetched: HttpResponse = await this.request(
        account,
        'REPORT',
        url,
        calendarMultigetBody(changed.slice(index, index + multigetSize)),
        { Depth: '1' },
      );
      events.push(...this.eventsOf(account, url, readMultistatus(fetched.body)));
    }
    return {
      isUnchanged: removed.length === 0 && changed.length === 0,
      isIncremental: true,
      events,
      removedRemoteIds: removed,
      replacedRemoteIds: changed.map((href: string): string => new URL(href, url).toString()),
      syncToken: writeCalDavSyncState({ ctag, token: next === undefined || next === '' ? token : next }),
    };
  }

  public async fetchRange(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const url: string = calendar.remoteId ?? '';
    const response: HttpResponse = await this.request(account, 'REPORT', url, calendarQueryBody(window), {
      Depth: '1',
    });
    return { isUnchanged: false, events: this.eventsOf(account, url, readMultistatus(response.body)) };
  }

  private eventsOf(
    account: Account,
    url: string,
    resources: ReadonlyArray<CalDavResourceDto>,
  ): ReadonlyArray<RemoteEvent> {
    const events: Array<RemoteEvent> = [];
    for (const resource of resources) {
      if (resource.calendarData === undefined) {
        continue;
      }
      const href: string = new URL(resource.href, url).toString();
      const read: IcsReadResult = readIcsEvents(resource.calendarData, {
        fallbackTimeZone: this.fallbackTimeZone(),
        ownEmails: [account.email],
      });
      for (const data of read.events) {
        if (!data.isCancelled) {
          events.push({
            remoteId: href,
            etag: resource.etag,
            rawIcs: resource.calendarData,
            data,
            isSeriesInstance: false,
          });
        }
      }
    }
    return events;
  }

  public async save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult> {
    const events: ReadonlyArray<CalendarEvent> = this.seriesWith(write.series, write.event);
    return this.put(account, calendar, write.remoteId, write.etag, write.rawIcs, events);
  }

  public async delete(account: Account, _calendar: CalendarRecord, target: RemoteDelete): Promise<void> {
    await this.request(
      account,
      'DELETE',
      target.remoteId,
      undefined,
      target.etag === undefined ? {} : { 'If-Match': target.etag },
    );
  }

  /** CalDAV series are expanded by Orbit, which has their rule already. */
  public async fetchSeriesRule(): Promise<undefined> {
    return Promise.resolve(undefined);
  }

  /** CalDAV series are ended by writing the series itself, as any change to it. */
  public async endSeries(): Promise<void> {
    await Promise.reject(new CalendarHttpError('A CalDAV series is changed by writing it whole.', 400));
  }

  public async respond(
    account: Account,
    calendar: CalendarRecord,
    response: RemoteResponse,
  ): Promise<RemoteWriteResult> {
    const own: ReadonlySet<string> = new Set<string>(
      response.ownEmails.map((email: string): string => email.toLowerCase()),
    );
    const answer: ResponseStatus = responseStatusOfInvitation(response.response);
    // iCloud schedules implicitly: changing the user's own PARTSTAT and saving tells the organiser.
    const events: ReadonlyArray<CalendarEvent> = response.series.map((record: EventRecord): CalendarEvent => ({
      ...record.event,
      myResponse: answer,
      attendees: record.event.attendees.map((attendee: CalendarAttendee): CalendarAttendee =>
        own.has(attendee.email) ? { ...attendee, response: answer } : attendee,
      ),
    }));
    return this.put(account, calendar, response.record.remoteId, response.record.etag, response.record.rawIcs, events);
  }

  private seriesWith(series: ReadonlyArray<EventRecord>, changed: CalendarEvent): ReadonlyArray<CalendarEvent> {
    const others: ReadonlyArray<CalendarEvent> = series
      .map((record: EventRecord): CalendarEvent => record.event)
      .filter((event: CalendarEvent): boolean => event.id !== changed.id);
    return [changed, ...others].sort(
      (left: CalendarEvent, right: CalendarEvent): number =>
        Number(left.recurrenceId !== undefined) - Number(right.recurrenceId !== undefined),
    );
  }

  private async put(
    account: Account,
    calendar: CalendarRecord,
    remoteId: string | undefined,
    etag: string | undefined,
    rawIcs: string | undefined,
    events: ReadonlyArray<CalendarEvent>,
  ): Promise<RemoteWriteResult> {
    const previous: IcsReadResult | undefined =
      rawIcs === undefined ? undefined : readIcsEvents(rawIcs, { fallbackTimeZone: 'UTC', ownEmails: [] });
    const writes: ReadonlyArray<IcsEventWrite> = events.map((event: CalendarEvent): IcsEventWrite => {
      const index: number =
        previous?.events.findIndex(
          (old: IcsEventData): boolean => (old.recurrenceId ?? '') === (event.recurrenceId ?? ''),
        ) ?? -1;
      const preserved: ReadonlyArray<IcsProperty> | undefined =
        index < 0 ? undefined : previous?.components[index]?.properties;
      const sequence: number = index < 0 ? 0 : (previous?.events[index]?.sequence ?? 0) + 1;
      // The alarms stay as the server had them unless the user changed the reminder Orbit shows.
      const keepsAlarms: boolean = index >= 0 && previous?.events[index]?.reminderMinutes === event.reminderMinutes;
      return {
        event: toIcsEventData(event, sequence),
        preserved,
        preservedComponents: keepsAlarms ? previous?.components[index]?.components : undefined,
      };
    });
    const text: string = writeIcsCalendar(writes, { now: Date.now() });
    const url: string =
      remoteId ?? new URL(`${this.ids.uid().replace(/@.*$/, '')}.ics`, calendar.remoteId ?? this.serverUrl).toString();
    // A new object must not replace one already there (If-None-Match: *); a known one must not
    // replace a newer copy (If-Match, RFC 4791 section 5.3.2). An object whose ETag Orbit never
    // learned is written without a condition rather than refused as if it were new.
    const conditions: Record<string, string> =
      remoteId === undefined ? { 'If-None-Match': '*' } : etag === undefined ? {} : { 'If-Match': etag };
    const response: HttpResponse = await this.request(account, 'PUT', url, text, {
      ...conditions,
      'Content-Type': 'text/calendar; charset=utf-8',
    });
    // A server that changed the object as it stored it sends no ETag (RFC 4791 section 5.3.4), so
    // ask for it, or the next change could not be made safely.
    const written: string | undefined =
      response.headers['etag'] ?? (await this.propfind(account, url, 0, CalDavRequest.ETag)).resources[0]?.etag;
    return { remoteId: url, etag: written, rawIcs: text };
  }

  private async propfind(account: Account, url: string, depth: number, body: string): Promise<Multistatus> {
    const response: HttpResponse = await this.request(account, 'PROPFIND', url, body, { Depth: String(depth) });
    return { url: response.headers['x-orbit-url'] ?? url, resources: readMultistatus(response.body) };
  }

  private async request(
    account: Account,
    method: string,
    firstUrl: string,
    body: string | undefined,
    headers: Readonly<Record<string, string>>,
  ): Promise<HttpResponse> {
    const password: string | undefined = await this.accounts.getPassword(account.id);
    if (password === undefined) {
      throw new CalendarAuthError(
        'iCloud needs a new app-specific password. Choose Sign in for the account in Settings › Accounts.',
      );
    }
    const authorization: string = `Basic ${Buffer.from(`${account.email}:${password}`, 'utf8').toString('base64')}`;
    let url: string = firstUrl;
    for (let redirect: number = 0; redirect <= maximumRedirects; redirect++) {
      // Credentials only ever go over HTTPS to iCloud's own hosts (iCloud moves accounts between
      // pNN-caldav.icloud.com hosts), or under test to the stand-in server alone.
      if (!mayReceiveICloudPassword(this.endpoint, url)) {
        throw new CalendarHttpError(`Refused to send the iCloud password to ${new URL(url).host}.`, 0);
      }
      const response: HttpResponse = await this.http.send({
        method,
        url,
        headers: {
          ...headers,
          Authorization: authorization,
          ...(body === undefined || headers['Content-Type'] !== undefined
            ? {}
            : { 'Content-Type': 'application/xml; charset=utf-8' }),
        },
        body,
      });
      const location: string | undefined = response.headers['location'];
      if (response.status >= 300 && response.status < 400 && location !== undefined) {
        url = new URL(location, url).toString();
        continue;
      }
      if (response.status === 403) {
        throw new CalendarHttpError('iCloud does not allow that change on this calendar.', 403);
      }
      if (response.status === 401) {
        // Not sent again until the user enters a new one: Apple locks accounts that keep failing.
        await this.accounts.reportPasswordRefused(account.id);
        throw new CalendarAuthError(
          'iCloud refused the app-specific password. Make a new one at account.apple.com, then choose Sign in for the account in Settings › Accounts.',
        );
      }
      if (response.status === 412) {
        throw new CalendarConflictError('The event changed in iCloud since Orbit last fetched it.');
      }
      if (response.status === 404 && method === 'DELETE') {
        return response;
      }
      if (response.status < 200 || response.status >= 300) {
        throw new CalendarHttpError(`iCloud answered ${String(response.status)}.`, response.status);
      }
      return { ...response, headers: { ...response.headers, 'x-orbit-url': url } };
    }
    throw new CalendarHttpError('iCloud redirected too many times.', 310);
  }
}
