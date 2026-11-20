import type { IcsEventData } from './ics-event-data';
import type { IcsProperty } from './ics-property';

/**
 * One event for {@link writeIcsCalendar}, with any properties to keep from the copy it was read from.
 */
export interface IcsEventWrite {
  readonly event: IcsEventData;
  readonly preserved?: ReadonlyArray<IcsProperty> | undefined;
}
