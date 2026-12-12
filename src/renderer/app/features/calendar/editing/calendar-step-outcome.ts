import type { CalendarEventId } from '@shared/calendar/models/calendar-event-id';

/**
 * What came of carrying out one step of undoing or redoing.
 */
export interface CalendarStepOutcome {
  readonly isDone: boolean;
  /** The event as saved; a remade event, or one moved to another calendar, has a new id. */
  readonly eventId?: CalendarEventId | undefined;
}
