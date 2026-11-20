import type { IcsComponent } from './ics-component';
import type { IcsEventData } from './ics-event-data';

/**
 * The events of an iCalendar file, and its METHOD (`REQUEST` for an invitation, `REPLY`, `CANCEL`).
 */
export interface IcsReadResult {
  readonly method?: string | undefined;
  readonly events: ReadonlyArray<IcsEventData>;
  /** Each event's VEVENT, in the same order, so a later write can keep what Orbit does not model. */
  readonly components: ReadonlyArray<IcsComponent>;
}
