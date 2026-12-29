import type { CivilDateTime } from '@shared/calendar/time/civil-date-time';
import { ianaTimeZoneFor } from '@shared/calendar/time/iana-time-zone-for';
import { instantFromZoned } from '@shared/calendar/time/instant-from-zoned';
import * as z from 'zod';
import type { ZodSafeParseResult, ZodType } from 'zod';

import { CalendarNetworkError } from '../http/calendar-network-error';
import { HttpClient } from '../http/http-client';
import type { HttpRequest } from '../http/http-request';
import type { HttpResponse } from '../http/http-response';
import type { FakeGraphChange } from './fake-graph-change';
import type { FakeGraphItem } from './fake-graph-item';
import type { FakeGraphRecurrence } from './fake-graph-recurrence';
import type { FakeGraphTime } from './fake-graph-time';
import type { FakeUploadSession } from './fake-upload-session';

const base: string = 'https://graph.microsoft.com/v1.0';
/** Where upload sessions take their pieces, as Outlook's own upload addresses are. */
const uploadBase: string = 'https://outlook.office.com/api/v2.0/fake-upload';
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
  /** What getSchedule answers for each person in the user's organisation, by address. */
  public readonly schedules: Map<string, Readonly<Record<string, unknown>>> = new Map<
    string,
    Readonly<Record<string, unknown>>
  >();
  /** The user's Outlook category list, as `outlookCategory` objects (`displayName`, `color`). */
  public readonly masterCategories: Array<Readonly<Record<string, unknown>>> = [];
  /** While true, the category list is refused (403), as an organisation's policy may refuse it. */
  public refusesCategories: boolean = false;
  public readonly calendarId: string = 'calendar-1';
  private readonly items: Map<string, FakeGraphItem> = new Map<string, FakeGraphItem>();
  /** Changes to single occurrences, by occurrence id. */
  private readonly exceptions: Map<string, Readonly<Record<string, unknown>>> = new Map<
    string,
    Readonly<Record<string, unknown>>
  >();
  private readonly cancelled: Set<string> = new Set<string>();
  private readonly attachments: Map<string, Array<Readonly<Record<string, unknown>>>> = new Map<
    string,
    Array<Readonly<Record<string, unknown>>>
  >();
  private readonly changes: Array<FakeGraphChange> = [];
  private readonly sessions: Map<string, FakeUploadSession> = new Map<string, FakeUploadSession>();
  private nextSession: number = 1;
  private nextAttachment: number = 1;
  private nextMeeting: number = 1;
  private clock: number = 1;
  private nextId: number = 1;

  /**
   * Puts an event on the server, as if made in Outlook.
   * @param fields Its properties; times in UTC.
   * @returns Returns its id.
   */
  public add(fields: Readonly<Record<string, unknown>>): string {
    const id: string = `AAMk-${String(this.nextId++)}`;
    this.items.set(id, { id, version: 1, fields: { type: 'singleInstance', isOrganizer: true, ...fields } });
    this.changed(id, false);
    return id;
  }

  /**
   * Attaches a file to an event, as Outlook keeps it: apart, listed and fetched on request.
   * @param id The event.
   * @param attachment Its `fileAttachment` properties, with `contentBytes`.
   * @returns Returns the attachment's id.
   */
  public attach(id: string, attachment: Readonly<Record<string, unknown>>): string {
    const list: Array<Readonly<Record<string, unknown>>> = this.attachments.get(id) ?? [];
    const attachmentId: string = `ATT-${String(this.nextAttachment++)}`;
    list.push({ '@odata.type': '#microsoft.graph.fileAttachment', isInline: false, ...attachment, id: attachmentId });
    this.attachments.set(id, list);
    this.change(id, { hasAttachments: true });
    return attachmentId;
  }

  /**
   * Changes an event as if in Outlook.
   * @param id The event or series.
   * @param fields What changes.
   */
  public change(id: string, fields: Readonly<Record<string, unknown>>): void {
    const item: FakeGraphItem | undefined = this.items.get(id);
    if (item !== undefined) {
      this.items.set(id, { id, version: item.version + 1, fields: { ...item.fields, ...fields } });
      this.changed(id, false);
    }
  }

  /** Deletes an event as if in Outlook. */
  public delete(id: string): void {
    this.remove(id);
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
    if (request.url.startsWith(`${uploadBase}/`)) {
      return this.upload(request);
    }
    if (!request.url.startsWith(`${base}/`)) {
      return json(404, { error: { code: 'NotFound' } });
    }
    const url: URL = new URL(request.url);
    const path: string = url.pathname.replace(/^\/v1\.0/, '');
    if (request.method === 'POST' && path === '/me/calendar/getSchedule') {
      return this.schedulesFor(request);
    }
    if (request.method === 'GET' && path === '/me/outlook/masterCategories') {
      return this.refusesCategories
        ? json(403, { error: { code: 'ErrorAccessDenied', message: 'Access is denied.' } })
        : json(200, {
            value: this.masterCategories.map(
              (category: Readonly<Record<string, unknown>>): Record<string, unknown> => ({
                id: `cat-${String(category['displayName'])}`,
                ...category,
              }),
            ),
          });
    }
    if (request.method === 'GET' && path === '/me/calendars') {
      return json(200, { value: [{ id: this.calendarId, name: 'Calendar', canEdit: true }] });
    }
    if (request.method === 'GET' && path === `/me/calendars/${this.calendarId}/calendarView`) {
      return json(200, { value: this.view(url) });
    }
    if (request.method === 'GET' && path === `/me/calendars/${this.calendarId}/calendarView/delta`) {
      return this.delta(url);
    }
    if (request.method === 'GET' && path === `/me/calendars/${this.calendarId}/events`) {
      return json(200, { value: this.filtered(url.searchParams.get('$filter') ?? '') });
    }
    if (request.method === 'POST' && path === `/me/calendars/${this.calendarId}/events`) {
      return this.create(request);
    }
    const sessionMatch: RegExpExecArray | null = /^\/me\/events\/([^/]+)\/attachments\/createUploadSession$/.exec(path);
    if (request.method === 'POST' && sessionMatch !== null) {
      return this.createUploadSession(decodeURIComponent(sessionMatch[1] ?? ''), request);
    }
    const attachmentMatch: RegExpExecArray | null = /^\/me\/events\/([^/]+)\/attachments(?:\/([^/]+))?$/.exec(path);
    if (request.method === 'POST' && attachmentMatch !== null && attachmentMatch[2] === undefined) {
      return this.addAttachment(decodeURIComponent(attachmentMatch[1] ?? ''), request);
    }
    if (request.method === 'DELETE' && attachmentMatch?.[2] !== undefined) {
      return this.removeAttachment(
        decodeURIComponent(attachmentMatch[1] ?? ''),
        decodeURIComponent(attachmentMatch[2]),
      );
    }
    if (request.method === 'GET' && attachmentMatch !== null) {
      const list: ReadonlyArray<Readonly<Record<string, unknown>>> = this.attachmentsOf(
        decodeURIComponent(attachmentMatch[1] ?? ''),
      );
      if (attachmentMatch[2] === undefined) {
        // Listing leaves the content out, as $select asks.
        return json(200, {
          value: list.map((item: Readonly<Record<string, unknown>>): Record<string, unknown> => {
            const { contentBytes: _bytes, ...rest } = item;
            return rest;
          }),
        });
      }
      const found: Readonly<Record<string, unknown>> | undefined = list.find(
        (item: Readonly<Record<string, unknown>>): boolean =>
          item['id'] === decodeURIComponent(attachmentMatch[2] ?? ''),
      );
      return found === undefined ? json(404, { error: { code: 'ErrorItemNotFound' } }) : json(200, found);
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

  /** The files an event has as Graph lists them: an occurrence shows its series' files. */
  public attachmentsOf(id: string): ReadonlyArray<Readonly<Record<string, unknown>>> {
    const own: ReadonlyArray<Readonly<Record<string, unknown>>> | undefined = this.attachments.get(id);
    if (own !== undefined || this.items.has(id)) {
      return own ?? [];
    }
    return this.attachments.get(id.replace(/-\d+$/, '')) ?? [];
  }

  private exists(id: string): boolean {
    return this.items.has(id) || this.occurrence(id) !== undefined;
  }

  /** As Graph does for a file under 3 MB: one request with its bytes in base64. */
  private addAttachment(id: string, request: HttpRequest): HttpResponse {
    if (!this.exists(id)) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    const body: Record<string, unknown> = bodySchema.parse(JSON.parse(request.body ?? '{}'));
    const bytes: unknown = body['contentBytes'];
    if (body['@odata.type'] !== '#microsoft.graph.fileAttachment' || typeof bytes !== 'string') {
      return json(400, { error: { code: 'ErrorInvalidRequest' } });
    }
    if (Buffer.from(bytes, 'base64').byteLength >= 3 * 1024 * 1024) {
      return json(413, { error: { code: 'ErrorRequestEntityTooLarge' } });
    }
    const attachmentId: string = this.attach(id, {
      name: body['name'],
      contentType: body['contentType'],
      size: Buffer.from(bytes, 'base64').byteLength,
      contentBytes: bytes,
    });
    return json(201, { id: attachmentId });
  }

  private removeAttachment(id: string, attachmentId: string): HttpResponse {
    const list: Array<Readonly<Record<string, unknown>>> = this.attachments.get(id) ?? [];
    const index: number = list.findIndex(
      (item: Readonly<Record<string, unknown>>): boolean => item['id'] === attachmentId,
    );
    if (index < 0) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    list.splice(index, 1);
    this.change(id, { hasAttachments: list.length > 0 });
    return { status: 204, headers: {}, body: '' };
  }

  private createUploadSession(id: string, request: HttpRequest): HttpResponse {
    if (!this.exists(id)) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    const body: Record<string, unknown> = bodySchema.parse(JSON.parse(request.body ?? '{}'));
    const item: Record<string, unknown> = bodySchema.parse(body['AttachmentItem']);
    const size: unknown = item['size'];
    if (item['attachmentType'] !== 'file' || typeof size !== 'number' || size > 150 * 1024 * 1024) {
      return json(400, { error: { code: 'ErrorInvalidRequest' } });
    }
    const session: string = `session-${String(this.nextSession++)}`;
    this.sessions.set(session, { eventId: id, name: item['name'], contentType: item['contentType'], size, chunks: [] });
    return json(201, {
      uploadUrl: `${uploadBase}/${session}?authtoken=fake`,
      expirationDateTime: '2030-01-01T00:00:00Z',
      nextExpectedRanges: ['0-'],
    });
  }

  /** A piece of an upload session's file, which must come in order and say where it goes. */
  private upload(request: HttpRequest): HttpResponse {
    const session: string = new URL(request.url).pathname.split('/').pop() ?? '';
    const upload: FakeUploadSession | undefined = this.sessions.get(session);
    const bytes: Uint8Array | undefined = request.bytes;
    if (request.method !== 'PUT' || upload === undefined || bytes === undefined) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    if (request.headers['Authorization'] !== undefined) {
      return json(401, { error: { code: 'InvalidAuthenticationToken' } });
    }
    const received: number = upload.chunks.reduce(
      (total: number, chunk: Uint8Array): number => total + chunk.byteLength,
      0,
    );
    const range: RegExpExecArray | null = /^bytes (\d+)-(\d+)\/(\d+)$/.exec(request.headers['Content-Range'] ?? '');
    if (
      range === null ||
      Number(range[1]) !== received ||
      Number(range[2]) !== received + bytes.byteLength - 1 ||
      Number(range[3]) !== upload.size ||
      bytes.byteLength > 4 * 1024 * 1024
    ) {
      return json(416, { error: { code: 'InvalidRange' } });
    }
    upload.chunks.push(new Uint8Array(bytes));
    if (received + bytes.byteLength < upload.size) {
      return json(200, { nextExpectedRanges: [`${String(received + bytes.byteLength)}-`] });
    }
    this.sessions.delete(session);
    this.attach(upload.eventId, {
      name: upload.name,
      contentType: upload.contentType,
      size: upload.size,
      contentBytes: Buffer.concat(upload.chunks).toString('base64'),
    });
    return { status: 201, headers: {}, body: '' };
  }

  /** As Graph does: each person's schedule, or an error for anyone whose times can't be seen. */
  private schedulesFor(request: HttpRequest): HttpResponse {
    const body: Record<string, unknown> = bodySchema.parse(JSON.parse(request.body ?? '{}'));
    const asked: ReadonlyArray<string> = z.array(z.string()).parse(body['schedules']);
    return json(200, {
      value: asked.map(
        (email: string): Readonly<Record<string, unknown>> =>
          this.schedules.get(email.toLowerCase()) ?? {
            scheduleId: email,
            error: { message: 'Not found in the organisation.', responseCode: 'ErrorMailRecipientNotFound' },
          },
      ),
    });
  }

  private create(request: HttpRequest): HttpResponse {
    const fields: Record<string, unknown> = this.normalised(bodySchema.parse(JSON.parse(request.body ?? '{}')));
    const id: string = `AAMk-${String(this.nextId++)}`;
    const type: string = fields['recurrence'] === undefined ? 'singleInstance' : 'seriesMaster';
    const item: FakeGraphItem = { id, version: 1, fields: { type, isOrganizer: true, ...fields } };
    this.items.set(id, item);
    this.changed(id, false);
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
      this.changed(id, false);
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
    this.changed(id, false);
    return json(200, this.occurrence(id));
  }

  private remove(id: string): HttpResponse {
    const item: FakeGraphItem | undefined = this.items.get(id);
    if (item !== undefined) {
      for (const occurrence of this.expand(item)) {
        this.changed(String(occurrence['id']), true);
      }
      this.items.delete(id);
      this.changed(id, true);
      return { status: 204, headers: {}, body: '' };
    }
    if (this.occurrence(id) === undefined) {
      return json(404, { error: { code: 'ErrorItemNotFound' } });
    }
    this.cancelled.add(id);
    this.changed(id, true);
    return { status: 204, headers: {}, body: '' };
  }

  private changed(id: string, isRemoval: boolean): void {
    this.changes.push({ at: this.clock++, id, isRemoval });
  }

  /** Graph's calendarView delta: the window whole, then only what changed since the link. */
  private delta(url: URL): HttpResponse {
    const token: string | null = url.searchParams.get('$deltatoken');
    const link: URL = new URL(`${base}/me/calendars/${this.calendarId}/calendarView/delta`);
    link.searchParams.set('$deltatoken', String(this.clock - 1));
    link.searchParams.set('startDateTime', url.searchParams.get('startDateTime') ?? '');
    link.searchParams.set('endDateTime', url.searchParams.get('endDateTime') ?? '');
    if (token === null) {
      return json(200, { value: this.view(url), '@odata.deltaLink': link.toString() });
    }
    const since: number = Number(token);
    const byId: Map<string, Record<string, unknown>> = new Map<string, Record<string, unknown>>();
    for (const change of this.changes.filter((item: FakeGraphChange): boolean => item.at > since)) {
      if (change.isRemoval) {
        byId.set(change.id, { id: change.id, '@removed': { reason: 'deleted' } });
        continue;
      }
      const item: FakeGraphItem | undefined = this.items.get(change.id);
      const current: ReadonlyArray<Record<string, unknown>> =
        item === undefined
          ? [this.occurrence(change.id) ?? { id: change.id, '@removed': { reason: 'deleted' } }]
          : item.fields['type'] === 'seriesMaster'
            ? this.expand(item)
            : [this.dto(item)];
      for (const event of current) {
        byId.set(String(event['id']), event);
      }
    }
    return json(200, { value: [...byId.values()], '@odata.deltaLink': link.toString() });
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

  /**
   * `/events` with the `$filter` Orbit's search sends: single events and series masters (as Graph
   * lists them, a master with its repeat) whose subject contains every word, ignoring case, and
   * whose first start falls in one of the spans.
   */
  private filtered(filter: string): ReadonlyArray<Record<string, unknown>> {
    const words: ReadonlyArray<string> = [...filter.matchAll(/contains\(subject,'((?:[^']|'')*)'\)/g)].map(
      (match: RegExpMatchArray): string => (match[1] ?? '').replace(/''/g, "'").toLowerCase(),
    );
    const spans: ReadonlyArray<readonly [number, number]> = [
      ...filter.matchAll(/start\/dateTime ge '([^']+)' and start\/dateTime lt '([^']+)'/g),
    ].map((match: RegExpMatchArray): readonly [number, number] => [
      Date.parse(`${match[1] ?? ''}Z`),
      Date.parse(`${match[2] ?? ''}Z`),
    ]);
    return [...this.items.values()]
      .filter((item: FakeGraphItem): boolean => {
        const value: unknown = item.fields['subject'];
        const subject: string = typeof value === 'string' ? value.toLowerCase() : '';
        const start: number = instantOf(item.fields['start']) ?? 0;
        return (
          words.every((word: string): boolean => subject.includes(word)) &&
          spans.some(([from, to]: readonly [number, number]): boolean => start >= from && start < to)
        );
      })
      .map((item: FakeGraphItem): Record<string, unknown> => this.dto(item));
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
    // As Outlook does, an online meeting asked for gets a Teams link of its own.
    if (fields['isOnlineMeeting'] === true) {
      result['onlineMeeting'] = {
        joinUrl: `https://teams.microsoft.com/l/meetup-join/fake-${String(this.nextMeeting++)}`,
      };
    }
    return result;
  }
}
