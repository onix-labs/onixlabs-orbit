import type { Account } from '@shared/accounts/account';
import type { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';
import type { RecurrenceRule } from '@shared/calendar/models/recurrence-rule';

import type { CalendarRecord } from '../storage/calendar-record';
import type { RemoteCalendar } from './remote-calendar';
import type { RemoteDelete } from './remote-delete';
import type { RemoteFetchResult } from './remote-fetch-result';
import type { RemoteResponse } from './remote-response';
import type { RemoteSeriesEnd } from './remote-series-end';
import type { RemoteWrite } from './remote-write';
import type { RemoteWriteResult } from './remote-write-result';
import type { SyncWindow } from './sync-window';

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

  /** Answers an invitation; the server tells the organiser. */
  public abstract respond(
    account: Account,
    calendar: CalendarRecord,
    response: RemoteResponse,
  ): Promise<RemoteWriteResult | undefined>;
}
