import type { CalendarEventId } from '../models/calendar-event-id';

/**
 * Puts a series back as it was kept, undoing the change made since.
 */
export interface RestoreSeriesRequest {
  readonly keptId: string;
  /**
   * The event the change made, such as the series split off by "this and following" or the series
   * moved to another calendar: it is deleted, unless it is part of the series put back.
   */
  readonly madeEventId?: CalendarEventId | undefined;
}
