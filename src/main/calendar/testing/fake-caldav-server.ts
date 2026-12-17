import { HttpClient } from '../http/http-client';
import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';
import type { FakeCalDavObject } from './fake-caldav-object';

const origin: string = 'https://caldav.test.example';
const home: string = '/u/calendars/';
const calendarPath: string = '/u/calendars/home/';

function xml(body: string): HttpResponse {
  return {
    status: 207,
    headers: {},
    body: `<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav" xmlns:cs="http://calendarserver.org/ns/">${body}</d:multistatus>`,
  };
}

function found(href: string, properties: string): string {
  return `<d:response><d:href>${href}</d:href><d:propstat><d:prop>${properties}</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`;
}

function escaped(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * A small stand-in for a CalDAV server (iCloud's, say), enough for the sync's journeys: discovery,
 * one calendar with a collection tag, calendar-query, calendar-multiget, PUT and DELETE with ETags,
 * and RFC 6578 sync-collection, which it can be told not to offer.
 */
export class FakeCalDavServer extends HttpClient {
  public static readonly url: string = `${origin}/`;
  public readonly requests: Array<HttpRequest> = [];
  /** Whether the server offers sync tokens; an older server doesn't. */
  public supportsSync: boolean = true;
  private readonly objects: Map<string, FakeCalDavObject> = new Map<string, FakeCalDavObject>();
  private readonly deleted: Map<string, number> = new Map<string, number>();
  private clock: number = 1;

  /** Puts an object on the server, as if made in Apple's Calendar. */
  public put(name: string, ics: string): void {
    const at: number = this.clock++;
    this.objects.set(`${calendarPath}${name}`, { ics, etag: `"${name}-${String(at)}"`, changedAt: at });
    this.deleted.delete(`${calendarPath}${name}`);
  }

  /** Deletes an object, as if in Apple's Calendar. */
  public remove(name: string): void {
    this.objects.delete(`${calendarPath}${name}`);
    this.deleted.set(`${calendarPath}${name}`, this.clock++);
  }

  public object(name: string): FakeCalDavObject | undefined {
    return this.objects.get(`${calendarPath}${name}`);
  }

  /** The REPORT requests of one kind (`calendar-query`, `sync-collection`, `calendar-multiget`). */
  public reports(kind: string): ReadonlyArray<HttpRequest> {
    return this.requests.filter(
      (request: HttpRequest): boolean => request.method === 'REPORT' && (request.body ?? '').includes(kind),
    );
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    this.requests.push(request);
    return Promise.resolve(this.answer(request));
  }

  private answer(request: HttpRequest): HttpResponse {
    const url: URL = new URL(request.url);
    if (url.origin !== origin) {
      return { status: 404, headers: {}, body: '' };
    }
    const body: string = request.body ?? '';
    switch (request.method) {
      case 'PROPFIND':
        return this.propfind(url.pathname, body);
      case 'REPORT':
        return this.report(body);
      case 'PUT':
        return this.write(url.pathname, request);
      case 'DELETE':
        this.remove(url.pathname.slice(calendarPath.length));
        return { status: 204, headers: {}, body: '' };
      default:
        return { status: 405, headers: {}, body: '' };
    }
  }

  private propfind(path: string, body: string): HttpResponse {
    if (path === '/') {
      return xml(found('/', '<d:current-user-principal><d:href>/u/</d:href></d:current-user-principal>'));
    }
    if (path === '/u/') {
      return xml(found('/u/', `<c:calendar-home-set><d:href>${home}</d:href></c:calendar-home-set>`));
    }
    if (path === home) {
      return xml(
        found(
          calendarPath,
          `<d:resourcetype><d:collection/><c:calendar/></d:resourcetype><d:displayname>Home</d:displayname><cs:getctag>ctag-${String(this.clock)}</cs:getctag><c:supported-calendar-component-set><c:comp name="VEVENT"/></c:supported-calendar-component-set>`,
        ),
      );
    }
    if (path === calendarPath && body.includes('getctag')) {
      return xml(
        found(
          calendarPath,
          `<cs:getctag>ctag-${String(this.clock)}</cs:getctag>${this.supportsSync ? `<d:sync-token>${this.token()}</d:sync-token>` : ''}`,
        ),
      );
    }
    const object: FakeCalDavObject | undefined = this.objects.get(path);
    return object === undefined
      ? { status: 404, headers: {}, body: '' }
      : xml(found(path, `<d:getetag>${escaped(object.etag)}</d:getetag>`));
  }

  private report(body: string): HttpResponse {
    if (body.includes('sync-collection')) {
      if (!this.supportsSync) {
        return { status: 403, headers: {}, body: '' };
      }
      const since: number = Number(/sync\/(\d+)/.exec(body)?.[1] ?? 'NaN');
      if (Number.isNaN(since)) {
        return { status: 403, headers: {}, body: '<d:error xmlns:d="DAV:"><d:valid-sync-token/></d:error>' };
      }
      const changed: string = [...this.objects]
        .filter(([, object]: [string, FakeCalDavObject]): boolean => object.changedAt > since)
        .map(([href, object]: [string, FakeCalDavObject]): string =>
          found(href, `<d:getetag>${escaped(object.etag)}</d:getetag>`),
        )
        .join('');
      const removed: string = [...this.deleted]
        .filter(([, at]: [string, number]): boolean => at > since)
        .map(
          ([href]: [string, number]): string =>
            `<d:response><d:href>${href}</d:href><d:status>HTTP/1.1 404 Not Found</d:status></d:response>`,
        )
        .join('');
      return xml(`${changed}${removed}<d:sync-token>${this.token()}</d:sync-token>`);
    }
    const wanted: ReadonlyArray<string> | undefined = body.includes('calendar-multiget')
      ? [...body.matchAll(/<d:href>([^<]+)<\/d:href>/g)].map((match: RegExpMatchArray): string => match[1] ?? '')
      : undefined;
    // A search's text-match on SUMMARY: every word in the title, ignoring case.
    const words: ReadonlyArray<string> = [...body.matchAll(/<c:text-match>([^<]*)<\/c:text-match>/g)].map(
      (match: RegExpMatchArray): string => (match[1] ?? '').toLowerCase(),
    );
    return xml(
      [...this.objects]
        .filter(([href]: [string, FakeCalDavObject]): boolean => wanted === undefined || wanted.includes(href))
        .filter(([, object]: [string, FakeCalDavObject]): boolean => {
          const summary: string = (/^SUMMARY[^:]*:(.*)$/m.exec(object.ics)?.[1] ?? '').toLowerCase();
          return words.every((word: string): boolean => summary.includes(word));
        })
        .map(([href, object]: [string, FakeCalDavObject]): string =>
          found(
            href,
            `<d:getetag>${escaped(object.etag)}</d:getetag><c:calendar-data>${escaped(object.ics)}</c:calendar-data>`,
          ),
        )
        .join(''),
    );
  }

  private write(path: string, request: HttpRequest): HttpResponse {
    const current: FakeCalDavObject | undefined = this.objects.get(path);
    const ifMatch: string | undefined = request.headers['If-Match'];
    if (request.headers['If-None-Match'] === '*' && current !== undefined) {
      return { status: 412, headers: {}, body: '' };
    }
    if (ifMatch !== undefined && ifMatch !== current?.etag) {
      return { status: 412, headers: {}, body: '' };
    }
    this.put(path.slice(calendarPath.length), request.body ?? '');
    return { status: 201, headers: { etag: this.objects.get(path)?.etag ?? '' }, body: '' };
  }

  private token(): string {
    return `${origin}/sync/${String(this.clock - 1)}`;
  }
}
