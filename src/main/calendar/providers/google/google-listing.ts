import type { GoogleCalendarContext } from './google-calendar-context';
import type { GoogleEventDto } from './google-event-dto';

/**
 * What one listing of a Google calendar's events found, over all its pages.
 */
export interface GoogleListing {
  readonly items: ReadonlyArray<GoogleEventDto>;
  readonly context: GoogleCalendarContext;
  /** `undefined` when Google gave none, or there were more pages than Orbit reads at once. */
  readonly syncToken: string | undefined;
}
