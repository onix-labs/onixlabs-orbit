import type { Account } from '@shared/accounts/account';
import type { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { EventAttachment } from '@shared/calendar/models/event-attachment';
import type { PersonSchedule } from '@shared/calendar/models/person-schedule';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';

import type { RemoteCategoryList } from '../categories/remote-category-list';
import type { CalendarRecord } from '../storage/calendar-record';
import { CalendarStoreError } from '../storage/calendar-store-error';
import type { EventRecord } from '../storage/event-record';
import type { QueuedRemoval } from '../storage/queued-removal';
import type { OutgoingEventFile } from './outgoing-event-file';
import type { RemoteAttachmentTarget } from './remote-attachment-target';
import type { RemoteCalendar } from './remote-calendar';
import type { RemoteDelete } from './remote-delete';
import type { RemoteEvent } from './remote-event';
import type { RemoteFetchResult } from './remote-fetch-result';
import type { RemoteResponse } from './remote-response';
import type { RemoteSearch } from './remote-search';
import type { RemoteSeriesEnd } from './remote-series-end';
import type { RemoteWrite } from './remote-write';
import type { RemoteWriteResult } from './remote-write-result';
import type { SyncWindow } from './sync-window';
import { unknownSchedules } from './unknown-schedules';

/**
 * One kind of calendar server: Microsoft Graph, CalDAV, or a published .ics feed. Orbit's own
 * calendars need no provider; they live only in the database.
 */
export abstract class CalendarProvider {
  public abstract readonly source: CalendarSourceKind;

  /** The calendars the account has. */
  public abstract listCalendars(account: Account): Promise<ReadonlyArray<RemoteCalendar>>;

  /** The calendar's events in the window. */
  public abstract fetchEvents(
    account: Account,
    calendar: CalendarRecord,
    window: SyncWindow,
  ): Promise<RemoteFetchResult>;

  /**
   * Every event in a span, fetched whole whatever the calendar's sync state: for a span beyond the
   * usual window that the user went to. Leaves the calendar's sync token alone.
   */
  public abstract fetchRange(
    account: Account,
    calendar: CalendarRecord,
    window: SyncWindow,
  ): Promise<RemoteFetchResult>;

  /**
   * The events with the words typed in spans Orbit doesn't keep, asked of the server for a search
   * and not kept. A server that can't search answers none.
   */
  public async searchEvents(
    _account: Account,
    _calendar: CalendarRecord,
    _search: RemoteSearch,
  ): Promise<ReadonlyArray<RemoteEvent>> {
    return Promise.resolve([]);
  }

  /** Creates or updates an event; throws CalendarConflictError when the server's copy changed. */
  public abstract save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult>;

  public abstract delete(account: Account, calendar: CalendarRecord, target: RemoteDelete): Promise<void>;

  /**
   * The repeat of a series the provider expands itself, so the user can see and change it.
   * @returns Returns the rule, or `undefined` when the provider keeps none Orbit can read.
   */
  public abstract fetchSeriesRule(
    account: Account,
    calendar: CalendarRecord,
    seriesRemoteId: string,
  ): Promise<RecurrenceRule | undefined>;

  /** Ends a series the provider expands just before one of its occurrences. */
  public abstract endSeries(account: Account, calendar: CalendarRecord, end: RemoteSeriesEnd): Promise<void>;

  /**
   * Other people's free and busy times over a span, where the service lets the user see them
   * (their organisation, or a calendar shared with them). Anyone it can't say about is unknown.
   */
  public async fetchSchedules(
    _account: Account,
    emails: ReadonlyArray<string>,
    _window: SyncWindow,
  ): Promise<ReadonlyArray<PersonSchedule>> {
    return Promise.resolve(unknownSchedules(emails));
  }

  /**
   * The files attached to an event the server keeps apart from it (Outlook); others send theirs
   * with the event.
   */
  public async listAttachments(
    _account: Account,
    _calendar: CalendarRecord,
    record: EventRecord,
  ): Promise<ReadonlyArray<EventAttachment>> {
    return Promise.resolve(record.event.attachments ?? []);
  }

  /**
   * The content of a file attached to an event and kept by the server (Outlook). An iCalendar
   * event carries its own, and a Google one only links to Drive, so neither is fetched here.
   * @returns Returns the bytes, or `undefined` when this server keeps none to fetch.
   */
  public async fetchAttachment(
    _account: Account,
    _calendar: CalendarRecord,
    _record: EventRecord,
    _attachmentId: string,
  ): Promise<Uint8Array | undefined> {
    return Promise.resolve(undefined);
  }

  /**
   * The account's category list with its colours (Outlook's). Never signs the account out: a
   * missing permission or a refusal is an outcome, not an error.
   * @returns Returns the list, or `undefined` when this kind of account keeps none.
   */
  public async fetchCategories(_account: Account): Promise<RemoteCategoryList | undefined> {
    return Promise.resolve(undefined);
  }

  /**
   * Adds a file to an event the server keeps files apart from (Outlook). Others refuse: Google
   * links files only from Drive, and Orbit doesn't write files into iCalendar events.
   */
  public async addAttachment(
    _account: Account,
    _calendar: CalendarRecord,
    _target: RemoteAttachmentTarget,
    _file: OutgoingEventFile,
  ): Promise<void> {
    return Promise.reject(new CalendarStoreError('This calendar doesn’t take files from Orbit.'));
  }

  /** Removes a file from an event the server keeps files apart from (Outlook). */
  public async removeAttachment(
    _account: Account,
    _calendar: CalendarRecord,
    _target: RemoteAttachmentTarget,
    _removal: QueuedRemoval,
  ): Promise<void> {
    return Promise.reject(new CalendarStoreError('This calendar doesn’t take files from Orbit.'));
  }

  /** Answers an invitation; the server tells the organiser. */
  public abstract respond(
    account: Account,
    calendar: CalendarRecord,
    response: RemoteResponse,
  ): Promise<RemoteWriteResult | undefined>;
}
