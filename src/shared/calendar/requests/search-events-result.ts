import type { CalendarOccurrence } from '../models/calendar-occurrence';

/**
 * What a search of the calendar found: each event once (a repeating one at its next occurrence),
 * those still to come apart from those that have been, both nearest to now first.
 */
export interface SearchEventsResult {
  /** Earliest first; an event under way counts as to come. */
  readonly upcoming: ReadonlyArray<CalendarOccurrence>;
  /** Latest first. */
  readonly past: ReadonlyArray<CalendarOccurrence>;
}
