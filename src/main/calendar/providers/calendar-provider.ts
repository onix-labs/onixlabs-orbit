import type { Account } from '@shared/accounts/account';
import type { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

import type { CalendarRecord } from '../storage/calendar-record';
import type { RemoteCalendar } from './remote-calendar';
import type { RemoteDelete } from './remote-delete';
import type { RemoteFetchResult } from './remote-fetch-result';
import type { RemoteResponse } from './remote-response';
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

  /** Creates or updates an event; throws CalendarConflictError when the server's copy changed. */
  public abstract save(account: Account, calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult>;

  public abstract delete(account: Account, calendar: CalendarRecord, target: RemoteDelete): Promise<void>;

  /** Answers an invitation; the server tells the organiser. */
  public abstract respond(
    account: Account,
    calendar: CalendarRecord,
    response: RemoteResponse,
  ): Promise<RemoteWriteResult | undefined>;
}
