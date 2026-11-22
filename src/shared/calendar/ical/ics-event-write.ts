import type { IcsComponent } from './ics-component';
import type { IcsEventData } from './ics-event-data';
import type { IcsProperty } from './ics-property';

/**
 * One event for {@link writeIcsCalendar}, with any properties to keep from the copy it was read from.
 */
export interface IcsEventWrite {
  readonly event: IcsEventData;
  readonly preserved?: ReadonlyArray<IcsProperty> | undefined;
  /**
   * The VEVENT's own components (its VALARMs) to write as they were, when the user didn't change
   * the reminder, so alarms Orbit doesn't show (a second one, an email one) are kept.
   */
  readonly preservedComponents?: ReadonlyArray<IcsComponent> | undefined;
}
