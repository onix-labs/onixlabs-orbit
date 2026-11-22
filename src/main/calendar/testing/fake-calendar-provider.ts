import type { Account } from '@shared/accounts/account';
import { CalendarSourceKind } from '@shared/calendar/models/calendar-source-kind';

import { toIcsEventData } from '../mapping/to-ics-event-data';
import { CalendarProvider } from '../providers/calendar-provider';
import type { RemoteCalendar } from '../providers/remote-calendar';
import type { RemoteDelete } from '../providers/remote-delete';
import type { RemoteEvent } from '../providers/remote-event';
import type { RemoteFetchResult } from '../providers/remote-fetch-result';
import type { RemoteResponse } from '../providers/remote-response';
import type { RemoteSeriesEnd } from '../providers/remote-series-end';
import type { RemoteWrite } from '../providers/remote-write';
import type { RemoteWriteResult } from '../providers/remote-write-result';
import type { SyncWindow } from '../providers/sync-window';
import type { CalendarRecord } from '../storage/calendar-record';

/**
 * A provider whose server is a few arrays the test fills, recording every change it is sent.
 */
export class FakeCalendarProvider extends CalendarProvider {
  public readonly source: CalendarSourceKind = CalendarSourceKind.Microsoft;
  public calendars: Array<RemoteCalendar> = [{ remoteId: 'cal-1', name: 'Calendar', isReadOnly: false }];
  public events: Array<RemoteEvent> = [];
  public readonly saved: Array<RemoteWrite> = [];
  public readonly deleted: Array<RemoteDelete> = [];
  public readonly responses: Array<RemoteResponse> = [];
  public readonly ended: Array<RemoteSeriesEnd> = [];
  /** The next save fails with this error. */
  public failNextSave: Error | undefined = undefined;
  /** The next fetch answers this (an incremental result, say) instead of every event. */
  public nextFetch: RemoteFetchResult | undefined = undefined;
  private nextId: number = 1;

  public async listCalendars(_account: Account): Promise<ReadonlyArray<RemoteCalendar>> {
    return Promise.resolve(this.calendars);
  }

  public async fetchEvents(_account: Account, _calendar: CalendarRecord): Promise<RemoteFetchResult> {
    const next: RemoteFetchResult | undefined = this.nextFetch;
    this.nextFetch = undefined;
    return Promise.resolve(next ?? { isUnchanged: false, events: this.events });
  }

  public readonly ranges: Array<SyncWindow> = [];

  public async fetchRange(
    _account: Account,
    _calendar: CalendarRecord,
    window: SyncWindow,
  ): Promise<RemoteFetchResult> {
    this.ranges.push(window);
    return Promise.resolve({ isUnchanged: false, events: this.events });
  }

  public async save(_account: Account, _calendar: CalendarRecord, write: RemoteWrite): Promise<RemoteWriteResult> {
    const failure: Error | undefined = this.failNextSave;
    this.failNextSave = undefined;
    if (failure !== undefined) {
      return Promise.reject(failure);
    }
    this.saved.push(write);
    const remoteId: string = write.remoteId ?? `remote-${String(this.nextId++)}`;
    // The server now has the event, so the next fetch returns it.
    this.events = [
      ...this.events.filter((event: RemoteEvent): boolean => event.remoteId !== remoteId),
      { remoteId, etag: 'etag-2', isSeriesInstance: false, data: toIcsEventData(write.event, 0) },
    ];
    return Promise.resolve({ remoteId, etag: 'etag-2' });
  }

  public async delete(_account: Account, _calendar: CalendarRecord, target: RemoteDelete): Promise<void> {
    this.deleted.push(target);
    await Promise.resolve();
  }

  public async fetchSeriesRule(): Promise<undefined> {
    return Promise.resolve(undefined);
  }

  public async endSeries(_account: Account, _calendar: CalendarRecord, end: RemoteSeriesEnd): Promise<void> {
    this.ended.push(end);
    await Promise.resolve();
  }

  public async respond(_account: Account, _calendar: CalendarRecord, response: RemoteResponse): Promise<undefined> {
    this.responses.push(response);
    return Promise.resolve(undefined);
  }
}
