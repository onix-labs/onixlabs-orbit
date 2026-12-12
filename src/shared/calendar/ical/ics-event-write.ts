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
   * The VEVENT's own components (its VALARMs) to write as they were, so alarms Orbit doesn't show
   * (an email one, one at a fixed time) are kept.
   */
  readonly preservedComponents?: ReadonlyArray<IcsComponent> | undefined;
  /**
   * The user didn't change the reminders, so the preserved components are the alarms, whole; when
   * not set, Orbit writes an alarm for each of the event's reminders beside them.
   */
  readonly keepsAlarms?: boolean | undefined;
}
