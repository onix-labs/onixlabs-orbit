import type { GraphRecurrencePattern } from './graph-recurrence-pattern';

/**
 * Graph's `patternedRecurrence`, as far as Orbit reads it.
 */
export interface GraphRecurrence {
  readonly pattern: GraphRecurrencePattern;
}
