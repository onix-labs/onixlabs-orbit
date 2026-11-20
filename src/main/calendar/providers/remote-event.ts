import type { IcsEventData } from '@shared/calendar/ical/ics-event-data';

/**
 * An event as a provider fetched it.
 */
export interface RemoteEvent {
  readonly remoteId: string;
  readonly etag?: string | undefined;
  readonly seriesRemoteId?: string | undefined;
  readonly rawIcs?: string | undefined;
  readonly data: IcsEventData;
  /** One occurrence of a series the provider expanded itself. */
  readonly isSeriesInstance: boolean;
}
