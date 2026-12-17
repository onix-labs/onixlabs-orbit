import type { Account } from '@shared/accounts/account';
import { allReminderMinutes } from '@shared/calendar/models/all-reminder-minutes';
import type { CalendarAttendee } from '@shared/calendar/models/calendar-attendee';
import type { CalendarEvent } from '@shared/calendar/models/calendar-event';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { ResponseStatus } from '@shared/calendar/models/response-status';
import { responseStatusOfInvitation } from '@shared/calendar/models/response-status-of-invitation';
import { alarmMinutes } from '@shared/calendar/ical/alarm-minutes';
import type { IcsComponent } from '@shared/calendar/ical/ics-component';
import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';
import type { IcsEventWrite } from '@shared/calendar/ical/ics-event-write';
import type { IcsProperty } from '@shared/calendar/ical/ics-property';
import type { IcsReadResult } from '@shared/calendar/ical/ics-read-result';
import { readIcsEvents } from '@shared/calendar/ical/read-ics-events';
import { writeIcsCalendar } from '@shared/calendar/ical/write-ics-calendar';

import type { AccountDirectory } from '../../../accounts/account-directory';
import { iCloudCalDavEndpoint } from '../../../accounts/icloud/icloud-caldav-endpoint';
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
import type { RemoteSearch } from '../remote-search';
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
import type { CalDavServer } from './caldav-server';
import type { CalDavServerSource } from './caldav-server-source';
import type { CalDavSession } from './caldav-session';
import { CalDavUntrustedAddressError } from './caldav-untrusted-address-error';
import { ICloudServerSource } from './icloud-server-source';
import type { Multistatus } from './multistatus';
import { readMultistatus } from './read-multistatus';

const maximumRedirects: number = 5;
/** Objects fetched in one calendar-multiget. */
const multigetSize: number = 50;

/**
 * Whether a step failed only because the server doesn't offer it (an error status, or an answer
 * that isn't XML), so Orbit can do without it. Refusing to send the password somewhere is never that.
 */
function isUnsupported(error: unknown): boolean {
  return (
    (error instanceof CalendarHttpError && !(error instanceof CalDavUntrustedAddressError)) ||
    error instanceof XmlParseError
  );
}

/**
 * Calendars on a CalDAV server (iCloud's, or any other: Fastmail, Nextcloud, a work server) with
 * the account's own password. Discovery follows RFC 6764: the principal, then its calendar home,
 * then the calendars in it, making do when a server leaves a step out. A series and its changed
 * occurrences are one object on the server, written back whole with its ETag so a newer copy is
 * never overwritten. The password goes only where the server's policy allows, redirects included.
 */
export class CalDavCalendarProvider extends CalendarProvider {
  public constructor(
    private readonly http: HttpClient,
    private readonly accounts: AccountDirectory,
    private readonly ids: IdSource,
    private readonly fallbackTimeZone: () => string,
    private readonly servers: CalDavServerSource = new ICloudServerSource(iCloudCalDavEndpoint),
    public readonly source: CalendarSourceKind = CalendarSourceKind.ICloud,
  ) {
    super();
  }

  public async listCalendars(account: Account): Promise<ReadonlyArray<RemoteCalendar>> {
    return this.discover(await this.sessionFor(account));
  }

  /**
   * Finds the calendars on a server with a password Orbit doesn't keep yet, to check them before an
   * account is added. A refused password is not reported against any account.
   * @param server The server.
   * @param username The name to sign in with.
   * @param password The password.
   * @returns Returns the calendars that hold events.
   * @throws CalendarAuthError when the server refuses the password; CalDavUntrustedAddressError when
   * it sends Orbit somewhere the password may not go; CalendarHttpError or CalendarNetworkError.
   */
  public async listCalendarsWith(
    server: CalDavServer,
    username: string,
    password: string,
  ): Promise<ReadonlyArray<RemoteCalendar>> {
    return this.discover({ server, authorization: this.authorizationOf(username, password) });
  }

  /**
   * The calendar's events: nothing when its collection tag hasn't changed; otherwise only the
   * objects changed or deleted since the last sync token (RFC 6578 sync-collection), fetched with
   * calendar-multiget; and the whole window when the server has no sync token or no longer honours
   * it.
   */
  public async fetchEvents(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    const session: CalDavSession = await this.sessionFor(account);
    const url: string = calendar.remoteId ?? '';
    const state: CalDavSyncState = readCalDavSyncState(calendar.syncToken);
    const tags: CalDavResourceDto | undefined = (await this.propfind(session, url, 0, CalDavRequest.CollectionTag))
      .resources[0];
    const ctag: string | undefined = tags?.ctag;
    if (ctag !== undefined && ctag === state.ctag && calendar.lastSyncedAt !== undefined) {
      return { isUnchanged: true, events: [], syncToken: writeCalDavSyncState(state) };
    }
    if (state.token !== undefined && calendar.lastSyncedAt !== undefined) {
      try {
        return await this.fetchChanges(account, session, url, state.token, ctag);
      } catch (error: unknown) {
        // A server without sync-collection or calendar-multiget, or one that no longer knows the
        // token, is read whole.
        if (!isUnsupported(error)) {
          throw error;
        }
      }
    }
    return {
      ...(await this.fetchRangeWith(account, session, calendar, window)),
      syncToken: writeCalDavSyncState({ ctag, token: tags?.syncToken }),
    };
  }

  public async fetchRange(account: Account, calendar: CalendarRecord, window: SyncWindow): Promise<RemoteFetchResult> {
    return this.fetchRangeWith(account, await this.sessionFor(account), calendar, window);
  }

  /**
   * A calendar-query REPORT for each span with a `text-match` on SUMMARY for each word, so a CalDAV
   * calendar is searched by title. A server that refuses the filter (it may, RFC 4791 section
   * 7.7) is searched no further.
   */
  public override async searchEvents(
    account: Account,
    calendar: CalendarRecord,
    search: RemoteSearch,
  ): Promise<ReadonlyArray<RemoteEvent>> {
    if (search.words.length === 0) {
      return [];
    }
    const session: CalDavSession = await this.sessionFor(account);
    const url: string = calendar.remoteId ?? '';
    const found: ReadonlyArray<ReadonlyArray<RemoteEvent>> = await Promise.all(
      search.spans.map(async (span: SyncWindow): Promise<ReadonlyArray<RemoteEvent>> => {
        const response: HttpResponse = await this.request(
          session,
          'REPORT',
          url,
          calendarQueryBody(span, search.words),
          { Depth: '1' },
        );
        return this.eventsOf(account, url, readMultistatus(response.body).slice(0, search.limit));
      }),
    );
    return found.flat();
  }

  public async save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult> {
    const events: ReadonlyArray<CalendarEvent> = this.seriesWith(write.series, write.event);
    return this.put(await this.sessionFor(account), calendar, write.remoteId, write.etag, write.rawIcs, events);
  }

  public async delete(account: Account, _calendar: CalendarRecord, target: RemoteDelete): Promise<void> {
    await this.request(
      await this.sessionFor(account),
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
    // iCloud (and any server with RFC 6638 implicit scheduling) tells the organiser when the user's
    // own PARTSTAT changes and the object is saved.
    const events: ReadonlyArray<CalendarEvent> = response.series.map((record: EventRecord): CalendarEvent => ({
      ...record.event,
      myResponse: answer,
      attendees: record.event.attendees.map((attendee: CalendarAttendee): CalendarAttendee =>
        own.has(attendee.email) ? { ...attendee, response: answer } : attendee,
      ),
    }));
    return this.put(
      await this.sessionFor(account),
      calendar,
      response.record.remoteId,
      response.record.etag,
      response.record.rawIcs,
      events,
    );
  }

  private async discover(session: CalDavSession): Promise<ReadonlyArray<RemoteCalendar>> {
    const start: string = session.server.url;
    let root: Multistatus | undefined = await this.optional(
      this.propfind(session, start, 0, CalDavRequest.CurrentUserPrincipal),
    );
    if (root?.resources[0]?.principalHref === undefined) {
      // A server that does not answer at the address given is found through its well-known
      // address (RFC 6764 section 5), which redirects to the CalDAV service.
      const wellKnown: Multistatus | undefined = await this.optional(
        this.propfind(session, new URL('/.well-known/caldav', start).toString(), 0, CalDavRequest.CurrentUserPrincipal),
      );
      if (wellKnown?.resources[0]?.principalHref !== undefined || root === undefined) {
        root = wellKnown;
      }
    }
    if (root === undefined) {
      throw new CalendarHttpError('The server did not answer as a calendar server does.', 404);
    }
    const principal: CalDavResourceDto | undefined = root.resources[0];
    if (principal?.principalHref === undefined) {
      // A server without current-user-principal (RFC 5397): the address given may be the calendar
      // home itself.
      return this.calendarsAt(session, root.url, 'The server did not say who the account is.');
    }
    // Relative addresses are resolved against where the answer came from, after any redirect.
    const principalUrl: string = new URL(principal.principalHref, root.url).toString();
    const homeResult: Multistatus = await this.propfind(session, principalUrl, 0, CalDavRequest.CalendarHome);
    const home: string | undefined = homeResult.resources[0]?.calendarHomeHref;
    // A server that names no calendar home may keep the calendars under the principal.
    const homeUrl: string = home === undefined ? homeResult.url : new URL(home, homeResult.url).toString();
    return this.calendarsAt(session, homeUrl, 'The server did not say where the calendars are.');
  }

  private async calendarsAt(
    session: CalDavSession,
    homeUrl: string,
    noneFound: string,
  ): Promise<ReadonlyArray<RemoteCalendar>> {
    const calendars: Multistatus | undefined = await this.optional(
      this.propfind(session, homeUrl, 1, CalDavRequest.Calendars),
    );
    if (!calendars?.resources.some((resource: CalDavResourceDto): boolean => resource.isCalendar)) {
      throw new CalendarHttpError(noneFound, 404);
    }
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

  /** What a step that a server may not offer found, or `undefined` when the server doesn't offer it. */
  private async optional(step: Promise<Multistatus>): Promise<Multistatus | undefined> {
    try {
      return await step;
    } catch (error: unknown) {
      if (!isUnsupported(error)) {
        throw error;
      }
      return undefined;
    }
  }

  private async fetchChanges(
    account: Account,
    session: CalDavSession,
    url: string,
    token: string,
    ctag: string | undefined,
  ): Promise<RemoteFetchResult> {
    const response: HttpResponse = await this.request(session, 'REPORT', url, syncCollectionBody(token), {});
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
        session,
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

  private async fetchRangeWith(
    account: Account,
    session: CalDavSession,
    calendar: CalendarRecord,
    window: SyncWindow,
  ): Promise<RemoteFetchResult> {
    const url: string = calendar.remoteId ?? '';
    const response: HttpResponse = await this.request(session, 'REPORT', url, calendarQueryBody(window), {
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
    session: CalDavSession,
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
      // The alarms stay as the server had them unless the user changed the reminders Orbit shows;
      // then those are written anew beside the ones Orbit doesn't show (fixed times, after the end).
      const old: IcsEventData | undefined = index < 0 ? undefined : previous?.events[index];
      const keepsAlarms: boolean =
        old !== undefined && allReminderMinutes(old).join() === allReminderMinutes(event).join();
      const components: ReadonlyArray<IcsComponent> =
        (index < 0 ? undefined : previous?.components[index]?.components) ?? [];
      return {
        event: toIcsEventData(event, sequence),
        preserved,
        preservedComponents: keepsAlarms
          ? components
          : components.filter((component: IcsComponent): boolean => alarmMinutes(component) === undefined),
        keepsAlarms,
      };
    });
    const text: string = writeIcsCalendar(writes, { now: Date.now() });
    const url: string =
      remoteId ??
      new URL(`${this.ids.uid().replace(/@.*$/, '')}.ics`, calendar.remoteId ?? session.server.url).toString();
    // A new object must not replace one already there (If-None-Match: *); a known one must not
    // replace a newer copy (If-Match, RFC 4791 section 5.3.2). An object whose ETag Orbit never
    // learned is written without a condition rather than refused as if it were new.
    const conditions: Record<string, string> =
      remoteId === undefined ? { 'If-None-Match': '*' } : etag === undefined ? {} : { 'If-Match': etag };
    const response: HttpResponse = await this.request(session, 'PUT', url, text, {
      ...conditions,
      'Content-Type': 'text/calendar; charset=utf-8',
    });
    // A server that changed the object as it stored it sends no ETag (RFC 4791 section 5.3.4), so
    // ask for it, or the next change could not be made safely.
    const written: string | undefined =
      response.headers['etag'] ?? (await this.propfind(session, url, 0, CalDavRequest.ETag)).resources[0]?.etag;
    return { remoteId: url, etag: written, rawIcs: text };
  }

  private async sessionFor(account: Account): Promise<CalDavSession> {
    const server: CalDavServer | undefined = await this.servers.serverFor(account);
    if (server === undefined) {
      throw new CalendarAuthError(
        'Orbit no longer knows this account’s calendar server. Remove the account in Settings › Accounts, then add it again.',
      );
    }
    const password: string | undefined = await this.accounts.getPassword(account.id);
    if (password === undefined) {
      throw new CalendarAuthError(server.missingPasswordMessage);
    }
    return {
      server,
      authorization: this.authorizationOf(server.username ?? account.email, password),
      accountId: account.id,
    };
  }

  private authorizationOf(username: string, password: string): string {
    return `Basic ${Buffer.from(`${username}:${password}`, 'utf8').toString('base64')}`;
  }

  private async propfind(session: CalDavSession, url: string, depth: number, body: string): Promise<Multistatus> {
    const response: HttpResponse = await this.request(session, 'PROPFIND', url, body, { Depth: String(depth) });
    return { url: response.headers['x-orbit-url'] ?? url, resources: readMultistatus(response.body) };
  }

  private async request(
    session: CalDavSession,
    method: string,
    firstUrl: string,
    body: string | undefined,
    headers: Readonly<Record<string, string>>,
  ): Promise<HttpResponse> {
    const server: CalDavServer = session.server;
    let url: string = firstUrl;
    for (let redirect: number = 0; redirect <= maximumRedirects; redirect++) {
      // Credentials only ever go where the server's policy allows: for iCloud, HTTPS to iCloud's
      // own hosts (it moves accounts between pNN-caldav.icloud.com hosts); for any other server,
      // the address the user gave and those they confirmed. A redirect anywhere else stops here.
      if (!server.mayReceivePassword(url)) {
        throw new CalDavUntrustedAddressError(server.name, new URL(url));
      }
      const response: HttpResponse = await this.http.send({
        method,
        url,
        headers: {
          ...headers,
          Authorization: session.authorization,
          ...(body === undefined || headers['Content-Type'] !== undefined
            ? {}
            : { 'Content-Type': 'application/xml; charset=utf-8' }),
        },
        body,
      });
      const location: string | undefined = response.headers['location'];
      if (response.status >= 300 && response.status < 400 && location !== undefined) {
        if (!URL.canParse(location, url)) {
          throw new CalendarHttpError(`${server.name} sent Orbit to an address it could not read.`, response.status);
        }
        url = new URL(location, url).toString();
        continue;
      }
      if (response.status === 403) {
        throw new CalendarHttpError(`${server.name} does not allow that change on this calendar.`, 403);
      }
      if (response.status === 401) {
        // Not sent again until the user enters a new one: servers (Apple's among them) lock
        // accounts that keep failing.
        if (session.accountId !== undefined) {
          await this.accounts.reportPasswordRefused(session.accountId);
        }
        throw new CalendarAuthError(server.refusedPasswordMessage);
      }
      if (response.status === 412) {
        throw new CalendarConflictError(`The event changed in ${server.name} since Orbit last fetched it.`);
      }
      if (response.status === 404 && method === 'DELETE') {
        return response;
      }
      if (response.status < 200 || response.status >= 300) {
        throw new CalendarHttpError(`${server.name} answered ${String(response.status)}.`, response.status);
      }
      return { ...response, headers: { ...response.headers, 'x-orbit-url': url } };
    }
    throw new CalendarHttpError(`${server.name} redirected too many times.`, 310);
  }
}
