import type { GraphRecurrencePattern } from './graph-recurrence-pattern';
import type { GraphRecurrenceRange } from './graph-recurrence-range';

/**
 * Graph's `patternedRecurrence`, as far as Orbit reads it.
 */
export interface GraphRecurrence {
  readonly pattern: GraphRecurrencePattern;
  readonly range?: GraphRecurrenceRange | undefined;
}
