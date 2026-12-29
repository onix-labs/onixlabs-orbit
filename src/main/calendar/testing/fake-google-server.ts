import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { CalendarNetworkError } from '../http/calendar-network-error';
import { HttpClient } from '../http/http-client';
import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';
import type { FakeGoogleItem } from './fake-google-item';
import type { FakeGoogleTimeInput } from './fake-google-time-input';

const day: number = 86_400_000;
const bodySchema: ZodType<Record<string, unknown>> = z.record(z.string(), z.unknown());
const timeSchema: ZodType<FakeGoogleTimeInput> = z.object({
  dateTime: z.string().optional(),
  date: z.string().optional(),
  timeZone: z.string().optional(),
});
const rulesSchema: ZodType<ReadonlyArray<string>> = z.array(z.string());

function json(status: number, body: unknown): HttpResponse {
  return { status, headers: {}, body: JSON.stringify(body) };
}

function instantOf(value: unknown): number {
  const parsed: ZodSafeParseResult<FakeGoogleTimeInput> = timeSchema.safeParse(value);
  if (!parsed.success) {
    return Number.NaN;
  }
  return Date.parse(parsed.data.dateTime ?? `${parsed.data.date ?? ''}T00:00:00Z`);
}

function compact(instant: number): string {
  return new Date(instant)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');
}

/**
 * A small stand-in for the Google Calendar API v3, enough for the sync's journeys: one calendar,
 * events created, patched (merging into what the server has) and deleted, ETags checked with
 * `If-Match`, daily or weekly series expanded into instances (`singleEvents=true`), and sync tokens
 * that list only what changed, deletions included, as Google's do.
 */
export class FakeGoogleServer extends HttpClient {
  public readonly requests: Array<HttpRequest> = [];
  /** While true, the server can't be reached, as when the computer is offline. */
  public isOffline: boolean = false;
  public readonly calendarId: string = 'ada@gmail.example';
  private readonly items: Map<string, FakeGoogleItem> = new Map<string, FakeGoogleItem>();
  /** Changed instances: their fields and when they changed. */
  private readonly exceptions: Map<string, FakeGoogleItem> = new Map<string, FakeGoogleItem>();
  /** Deleted events and instances, and when. */
  private readonly deleted: Map<string, number> = new Map<string, number>();
  private clock: number = 1;
  private nextId: number = 1;

  /**
   * Puts an event on the server, as if made in Google Calendar.
   * @param fields Its properties.
   * @returns Returns its id.
   */
  public add(fields: Readonly<Record<string, unknown>>): string {
    const id: string = `google${String(this.nextId++)}`;
    this.items.set(id, this.itemOf(id, 1, { iCalUID: `${id}@google.com`, status: 'confirmed', ...fields }));
    return id;
  }

  /** The id of the event made last. */
  public lastId(): string {
    return `google${String(this.nextId - 1)}`;
  }

  public item(id: string): FakeGoogleItem | undefined {
    return this.items.get(id);
  }

  /** Every request with this method, for checking what was sent. */
  public sent(method: string): ReadonlyArray<HttpRequest> {
    return this.requests.filter((request: HttpRequest): boolean => request.method === method);
  }

  /** The instances of a series, as `singleEvents=true` lists them. */
  public instancesOf(id: string): ReadonlyArray<Record<string, unknown>> {
    const item: FakeGoogleItem | undefined = this.items.get(id);
    return item === undefined
      ? []
      : this.expand(item).filter((instance: Record<string, unknown>): boolean => instance['status'] !== 'cancelled');
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    if (this.isOffline) {
      return Promise.reject(new CalendarNetworkError('The server could not be reached.'));
    }
    this.requests.push(request);
    return Promise.resolve(this.answer(request));
  }

  private answer(request: HttpRequest): HttpResponse {
    const url: URL = new URL(request.url);
    const path: string = url.pathname.replace(/^\/calendar\/v3/, '');
    if (request.method === 'GET' && path === '/users/me/calendarList') {
      return json(200, { items: [{ id: this.calendarId, summary: 'Ada', accessRole: 'owner' }] });
    }
    const events: string = `/calendars/${encodeURIComponent(this.calendarId)}/events`;
    if (path === events && request.method === 'GET') {
      return this.list(url);
    }
    if (path === events && request.method === 'POST') {
      const fields: Record<string, unknown> = this.withConference(
        bodySchema.parse(JSON.parse(request.body ?? '{}')),
        url,
      );
      const id: string = `google${String(this.nextId++)}`;
      const item: FakeGoogleItem = this.itemOf(id, 1, { iCalUID: `${id}@google.com`, status: 'confirmed', ...fields });
      this.items.set(id, item);
      return json(200, this.dto(item));
    }
    if (!path.startsWith(`${events}/`)) {
      return json(404, { error: { errors: [{ reason: 'notFound' }] } });
    }
    const id: string = decodeURIComponent(path.slice(events.length + 1));
    switch (request.method) {
      case 'GET':
        return this.get(id);
      case 'PATCH':
        return this.patch(id, request);
      case 'DELETE':
        return this.remove(id);
      default:
        return json(405, { error: {} });
    }
  }

  /**
   * As Google does, makes a Meet call for an event that asks for one, but only when the request
   * says it understands conference data (`conferenceDataVersion=1`); otherwise drops the request.
   */
  private withConference(fields: Record<string, unknown>, url: URL): Record<string, unknown> {
    const { conferenceData, ...rest } = fields;
    if (conferenceData === undefined || url.searchParams.get('conferenceDataVersion') !== '1') {
      return rest;
    }
    const link: string = `https://meet.google.com/fake-${String(this.nextId)}`;
    return {
      ...rest,
      hangoutLink: link,
      conferenceData: { entryPoints: [{ entryPointType: 'video', uri: link }] },
    };
  }

  private list(url: URL): HttpResponse {
    const token: string | null = url.searchParams.get('syncToken');
    // Every change so far is at or before the last tick; the next one comes after it.
    const nextSyncToken: string = `token-${String(this.clock - 1)}`;
    if (token !== null) {
      const since: number = Number(token.replace('token-', ''));
      return json(200, { items: this.changesSince(since), nextSyncToken, timeZone: 'Europe/London' });
    }
    const from: number = Date.parse(url.searchParams.get('timeMin') ?? '');
    const to: number = Date.parse(url.searchParams.get('timeMax') ?? '');
    // A search (`q`) finds events with every word in their title, notes or place, as Google's does.
    const words: ReadonlyArray<string> = (url.searchParams.get('q') ?? '').toLowerCase().split(/\s+/).filter(Boolean);
    const limit: number = Number(url.searchParams.get('maxResults') ?? '2500');
    const items: ReadonlyArray<Record<string, unknown>> = this.everything()
      .filter(
        (event: Record<string, unknown>): boolean =>
          event['status'] !== 'cancelled' &&
          instantOf(event['start']) < to &&
          instantOf(event['end']) > from &&
          words.every((word: string): boolean =>
            ['summary', 'description', 'location'].some((key: string): boolean => {
              const value: unknown = event[key];
              return typeof value === 'string' && value.toLowerCase().includes(word);
            }),
          ),
      )
      .slice(0, limit);
    return json(200, { items, nextSyncToken, timeZone: 'Europe/London' });
  }

  private changesSince(since: number): ReadonlyArray<Record<string, unknown>> {
    const changed: Array<Record<string, unknown>> = this.everything().filter(
      (event: Record<string, unknown>): boolean => Number(event['changedAt']) > since,
    );
    for (const [id, at] of this.deleted) {
      if (at > since && !changed.some((event: Record<string, unknown>): boolean => event['id'] === id)) {
        changed.push({ id, status: 'cancelled' });
      }
    }
    return changed;
  }

  /** Singles and every instance of every series, cancelled instances included. */
  private everything(): ReadonlyArray<Record<string, unknown>> {
    const all: Array<Record<string, unknown>> = [];
    for (const item of this.items.values()) {
      all.push(...(item.fields['recurrence'] === undefined ? [this.dto(item)] : this.expand(item)));
    }
    return all;
  }

  private get(id: string): HttpResponse {
    const item: FakeGoogleItem | undefined = this.items.get(id);
    if (item !== undefined) {
      return json(200, this.dto(item));
    }
    const instance: Record<string, unknown> | undefined = this.instance(id);
    return instance === undefined ? json(404, { error: { errors: [{ reason: 'notFound' }] } }) : json(200, instance);
  }

  private patch(id: string, request: HttpRequest): HttpResponse {
    const changes: Record<string, unknown> = bodySchema.parse(JSON.parse(request.body ?? '{}'));
    const etag: string | undefined = request.headers['If-Match'];
    const item: FakeGoogleItem | undefined = this.items.get(id);
    if (item !== undefined) {
      if (etag !== undefined && etag !== this.etagOf(item)) {
        return json(412, { error: { errors: [{ reason: 'conditionNotMet' }] } });
      }
      const fields: Record<string, unknown> = { ...item.fields, ...changes };
      if (Array.isArray(changes['recurrence']) && changes['recurrence'].length === 0) {
        delete fields['recurrence'];
      }
      const updated: FakeGoogleItem = this.itemOf(id, item.version + 1, fields);
      this.items.set(id, updated);
      return json(200, this.dto(updated));
    }
    const instance: Record<string, unknown> | undefined = this.instance(id);
    if (instance === undefined) {
      return json(404, { error: { errors: [{ reason: 'notFound' }] } });
    }
    if (etag !== undefined && etag !== instance['etag']) {
      return json(412, { error: { errors: [{ reason: 'conditionNotMet' }] } });
    }
    const previous: FakeGoogleItem | undefined = this.exceptions.get(id);
    this.exceptions.set(id, this.itemOf(id, (previous?.version ?? 1) + 1, { ...(previous?.fields ?? {}), ...changes }));
    return json(200, this.instance(id));
  }

  private remove(id: string): HttpResponse {
    if (this.items.delete(id) || this.instance(id) !== undefined) {
      this.deleted.set(id, this.clock++);
      return { status: 204, headers: {}, body: '' };
    }
    return json(410, { error: { errors: [{ reason: 'deleted' }] } });
  }

  private expand(master: FakeGoogleItem): ReadonlyArray<Record<string, unknown>> {
    const rules: ZodSafeParseResult<ReadonlyArray<string>> = rulesSchema.safeParse(master.fields['recurrence']);
    const rule: string = rules.success
      ? (rules.data.find((line: string): boolean => line.startsWith('RRULE:')) ?? '')
      : '';
    const interval: number = Number(/INTERVAL=(\d+)/.exec(rule)?.[1] ?? '1');
    const count: number = Number(/COUNT=(\d+)/.exec(rule)?.[1] ?? '60');
    const untilText: string | undefined = /UNTIL=(\d{8}T\d{6}Z)/.exec(rule)?.[1];
    const until: number =
      untilText === undefined
        ? Number.POSITIVE_INFINITY
        : Date.parse(untilText.replace(/(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/, '$1-$2-$3T$4:$5:$6Z'));
    const everyDays: number = (rule.includes('FREQ=DAILY') ? 1 : 7) * interval;
    const start: number = instantOf(master.fields['start']);
    const length: number = instantOf(master.fields['end']) - start;
    const zone: unknown = timeSchema.safeParse(master.fields['start']).data?.timeZone;
    const instances: Array<Record<string, unknown>> = [];
    for (let index: number = 0; index < count; index++) {
      const originalStart: number = start + index * everyDays * day;
      if (originalStart > until) {
        break;
      }
      const id: string = `${master.id}_${compact(originalStart)}`;
      const exception: FakeGoogleItem | undefined = this.exceptions.get(id);
      const deletedAt: number | undefined = this.deleted.get(id);
      const { recurrence: _recurrence, ...fields } = master.fields;
      instances.push({
        ...fields,
        start: { dateTime: new Date(originalStart).toISOString(), timeZone: zone },
        end: { dateTime: new Date(originalStart + length).toISOString(), timeZone: zone },
        ...(exception?.fields ?? {}),
        id,
        recurringEventId: master.id,
        originalStartTime: { dateTime: new Date(originalStart).toISOString(), timeZone: zone },
        etag: `"${id}-${String(master.version)}-${String(exception?.version ?? 1)}"`,
        status: deletedAt === undefined ? 'confirmed' : 'cancelled',
        changedAt: Math.max(master.changedAt, exception?.changedAt ?? 0, deletedAt ?? 0),
      });
    }
    return instances;
  }

  private instance(id: string): Record<string, unknown> | undefined {
    const master: FakeGoogleItem | undefined = this.items.get(id.replace(/_\d{8}T\d{6}Z$/, ''));
    return master === undefined
      ? undefined
      : this.expand(master).find(
          (instance: Record<string, unknown>): boolean => instance['id'] === id && instance['status'] !== 'cancelled',
        );
  }

  private itemOf(id: string, version: number, fields: Readonly<Record<string, unknown>>): FakeGoogleItem {
    return { id, version, changedAt: this.clock++, fields };
  }

  private dto(item: FakeGoogleItem): Record<string, unknown> {
    return { ...item.fields, id: item.id, etag: this.etagOf(item), changedAt: item.changedAt };
  }

  private etagOf(item: FakeGoogleItem): string {
    return `"${item.id}-${String(item.version)}"`;
  }
}
