import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import { z, type ZodSafeParseResult, type ZodType } from 'zod';

import { CalendarNetworkError } from '../http/calendar-network-error';
import { HttpClient } from '../http/http-client';
import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';
import type { FakeGraphItem } from './fake-graph-item';
import type { FakeGraphRecurrence } from './fake-graph-recurrence';
import type { FakeGraphTime } from './fake-graph-time';

const base: string = 'https://graph.microsoft.com/v1.0';
const day: number = 86_400_000;
const timeSchema: ZodType<FakeGraphTime> = z.object({ dateTime: z.string(), timeZone: z.string().optional() });
const recurrenceSchema: ZodType<FakeGraphRecurrence> = z.object({
  pattern: z.object({ type: z.string(), interval: z.number() }),
  range: z.object({ type: z.string(), numberOfOccurrences: z.number().optional(), endDate: z.string().optional() }),
});
const bodySchema: ZodType<Record<string, unknown>> = z.record(z.string(), z.unknown());

function json(status: number, body: unknown): HttpResponse {
  return { status, headers: {}, body: JSON.stringify(body) };
}

function graphTime(instant: number): FakeGraphTime {
  return { dateTime: new Date(instant).toISOString().replace('Z', '0000'), timeZone: 'UTC' };
}

function instantOf(value: unknown): number | undefined {
  const parsed: ZodSafeParseResult<FakeGraphTime> = timeSchema.safeParse(value);
  if (!parsed.success) {
    return undefined;
  }
  const match: RegExpExecArray | null = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})/.exec(parsed.data.dateTime);
  if (match === null) {
    return undefined;
  }
  const wall: CivilDateTime = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
    hour: Number(match[4]),
    minute: Number(match[5]),
    second: Number(match[6]),
  };
  return instantFromZoned(wall, ianaTimeZoneFor(parsed.data.timeZone ?? 'UTC') ?? 'UTC');
}

/**
 * A small stand-in for Microsoft Graph's calendar API, enough for the sync's journeys: one
 * calendar, events created, changed (a PATCH merges into what the server has, as Graph's does) and
 * deleted, ETags checked with `If-Match`, and daily or weekly series expanded into occurrences in
 * `calendarView`, each changeable or deletable on its own.
 */
export class FakeGraphServer extends HttpClient {
  public readonly requests: Array<HttpRequest> = [];
  /** While true, the server can't be reached, as when the computer is offline. */
  public isOffline: boolean = false;
  public readonly calendarId: string = 'calendar-1';
  private readonly items: Map<string, FakeGraphItem> = new Map<string, FakeGraphItem>();
  /** Changes to single occurrences, by occurrence id. */
  private readonly exceptions: Map<string, Readonly<Record<string, unknown>>> = new Map<
    string,
    Readonly<Record<string, unknown>>
  >();
  private readonly cancelled: Set<string> = new Set<string>();
  private nextId: number = 1;

  /**
   * Puts an event on the server, as if made in Outlook.
   * @param fields Its properties; times in UTC.
   * @returns Returns its id.
   */
  public add(fields: Readonly<Record<string, unknown>>): string {
    const id: string = `AAMk-${String(this.nextId++)}`;
    this.items.set(id, { id, version: 1, fields: { type: 'singleInstance', isOrganizer: true, ...fields } });
    return id;
  }

  /** The id of the event made last. */
  public lastId(): string {
    return `AAMk-${String(this.nextId - 1)}`;
  }

  /** The event or series as the server has it now. */
  public item(id: string): FakeGraphItem | undefined {
    return this.items.get(id);
  }

  /** Every request with this method, for checking what was sent. */
  public sent(method: string): ReadonlyArray<HttpRequest> {
    return this.requests.filter((request: HttpRequest): boolean => request.method === method);
  }

  /** The occurrences of a series as the server would list them. */
  public occurrencesOf(id: string): ReadonlyArray<Record<string, unknown>> {
    const item: FakeGraphItem | undefined = this.items.get(id);
    return item === undefined ? [] : this.expand(item);
  }

  public async send(request: HttpRequest): Promise<HttpResponse> {
    if (this.isOffline) {
      return Promise.reject(new CalendarNetworkError('The server could not be reached.'));
    }
    this.requests.push(request);
    return Promise.resolve(this.answer(request));
  }

  private answer(request: HttpRequest): HttpResponse {
    if (!request.url.startsWith(`${base}/`)) {
      return json(404, { error: { code: 'NotFound' } });
    }
    const url: URL = new URL(request.url);
    const path: string = url.pathname.replace(/^\/v1\.0/, '');
    if (request.method === 'GET' && path === '/me/calendars') {
      return json(200, { value: [{ id: this.calendarId, name: 'Calendar', canEdit: true }] });
    }
    if (request.method === 'GET' && path === `/me/calendars/${this.calendarId}/calendarView`) {
      return json(200, { value: this.view(url) });
    }
    if (request.method === 'POST' && path === `/me/calendars/${this.calendarId}/events`) {
      return this.create(request);
    }
    const eventMatch: RegExpExecArray | null = /^\/me\/events\/([^/]+)$/.exec(path);
    const id: string = decodeURIComponent(eventMatch?.[1] ?? '');
    if (eventMatch === null) {
      return json(404, { error: { code: 'NotFound' } });
    }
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

  private create(request: HttpRequest): HttpResponse {
    const fields: Record<string, unknown> = this.normalised(bodySchema.parse(JSON.parse(request.body ?? '{}')));
    const id: string = `AAMk-${String(this.nextId++)}`;
    const type: string = fields['recurrence'] === undefined ? 'singleInstance' : 'seriesMaster';
    const item: FakeGraphItem = { id, version: 1, fields: { type, isOrganizer: true, ...fields } };
    this.items.set(id, item);
    return json(201, this.dto(item));
  }

  private get(id: string): HttpResponse {
    const item: FakeGraphItem | undefined = this.items.get(id);
    if (item !== undefined) {
      return json(200, this.dto(item));
    }
    const occurrence: Record<string, unknown> | undefined = this.occurrence(id);
    return occurrence === undefined ? json(404, { error: { code: 'ErrorItemNotFound' } }) : json(200, occurrence);
  }

  private patch(id: string, request: HttpRequest): HttpResponse {
    const changes: Record<string, unknown> = this.normalised(bodySchema.parse(JSON.parse(request.body ?? '{}')));
    const item: FakeGraphItem | undefined = this.items.get(id);
    if (item !== undefined) {
      if (request.headers['If-Match'] !== undefined && request.headers['If-Match'] !== this.etagOf(item)) {
        return json(412, { error: { code: 'ErrorIrresolvableConflict' } });
      }
      const fields: Record<string, unknown> = { ...item.fields, ...changes };
      if (changes['recurrence'] === null) {
        delete fields['recurrence'];
        fields['type'] = 'singleInstance';
      } else if (changes['recurrence'] !== undefined) {
        fields['type'] = 'seriesMaster';
      }
      const updated: FakeGraphItem = { id, version: item.version + 1, fields };
      this.items.set(id, updated);
      return json(200, this.dto(updated));
    }
    const occurrence: Record<string, unknown> | undefined = this.occurrence(id);
    if (occurrence === undefined) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    if (request.headers['If-Match'] !== undefined && request.headers['If-Match'] !== occurrence['@odata.etag']) {
      return json(412, { error: { code: 'ErrorIrresolvableConflict' } });
    }
    this.exceptions.set(id, { ...(this.exceptions.get(id) ?? {}), ...changes, version: this.versionOf(id) + 1 });
    return json(200, this.occurrence(id));
  }

  private remove(id: string): HttpResponse {
    if (this.items.delete(id)) {
      return { status: 204, headers: {}, body: '' };
    }
    if (this.occurrence(id) === undefined) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    this.cancelled.add(id);
    return { status: 204, headers: {}, body: '' };
  }

  private view(url: URL): ReadonlyArray<Record<string, unknown>> {
    const from: number = Date.parse(url.searchParams.get('startDateTime') ?? '');
    const to: number = Date.parse(url.searchParams.get('endDateTime') ?? '');
    const all: Array<Record<string, unknown>> = [];
    for (const item of this.items.values()) {
      all.push(...(item.fields['type'] === 'seriesMaster' ? this.expand(item) : [this.dto(item)]));
    }
    return all.filter((event: Record<string, unknown>): boolean => {
      const start: number = instantOf(event['start']) ?? 0;
      const end: number = instantOf(event['end']) ?? 0;
      return start < to && end > from;
    });
  }

  private expand(item: FakeGraphItem): ReadonlyArray<Record<string, unknown>> {
    const recurrence: ZodSafeParseResult<FakeGraphRecurrence> = recurrenceSchema.safeParse(item.fields['recurrence']);
    if (!recurrence.success) {
      return [];
    }
    const { pattern, range } = recurrence.data;
    const everyDays: number = (pattern.type === 'daily' ? 1 : 7) * pattern.interval;
    const start: number = instantOf(item.fields['start']) ?? 0;
    const length: number = (instantOf(item.fields['end']) ?? start) - start;
    const last: number =
      range.type === 'endDate' && range.endDate !== undefined
        ? Date.parse(`${range.endDate}T23:59:59Z`)
        : Number.POSITIVE_INFINITY;
    const count: number = range.type === 'numbered' ? (range.numberOfOccurrences ?? 1) : 60;
    const occurrences: Array<Record<string, unknown>> = [];
    for (let index: number = 0; index < count; index++) {
      const occurrenceStart: number = start + index * everyDays * day;
      if (occurrenceStart > last) {
        break;
      }
      const id: string = `${item.id}-${String(index)}`;
      if (this.cancelled.has(id)) {
        continue;
      }
      const exception: Readonly<Record<string, unknown>> | undefined = this.exceptions.get(id);
      const { recurrence: _recurrence, ...fields } = item.fields;
      occurrences.push({
        ...fields,
        start: graphTime(occurrenceStart),
        end: graphTime(occurrenceStart + length),
        ...(exception ?? {}),
        id,
        type: exception === undefined ? 'occurrence' : 'exception',
        seriesMasterId: item.id,
        '@odata.etag': `W/"${id}-${String(this.versionOf(id))}-${String(item.version)}"`,
      });
    }
    return occurrences;
  }

  private occurrence(id: string): Record<string, unknown> | undefined {
    const masterId: string = id.replace(/-\d+$/, '');
    const master: FakeGraphItem | undefined = this.items.get(masterId);
    return master === undefined
      ? undefined
      : this.expand(master).find((event: Record<string, unknown>): boolean => event['id'] === id);
  }

  private versionOf(occurrenceId: string): number {
    const version: unknown = this.exceptions.get(occurrenceId)?.['version'];
    return typeof version === 'number' ? version : 1;
  }

  private dto(item: FakeGraphItem): Record<string, unknown> {
    return { ...item.fields, id: item.id, '@odata.etag': this.etagOf(item) };
  }

  private etagOf(item: FakeGraphItem): string {
    return `W/"${item.id}-${String(item.version)}"`;
  }

  /** Times arrive on the event's own wall clock; the server keeps them in UTC, as it answers. */
  private normalised(fields: Record<string, unknown>): Record<string, unknown> {
    const result: Record<string, unknown> = { ...fields };
    for (const key of ['start', 'end']) {
      const instant: number | undefined = instantOf(fields[key]);
      if (instant !== undefined) {
        result[key] = graphTime(instant);
      }
    }
    const zone: ZodSafeParseResult<FakeGraphTime> = timeSchema.safeParse(fields['start']);
    if (zone.success && zone.data.timeZone !== undefined) {
      result['originalStartTimeZone'] = zone.data.timeZone;
    }
    return result;
  }
}
