import type { GraphRecurrencePatternDto } from './graph-recurrence-pattern-dto';
import type { GraphRecurrenceRangeDto } from './graph-recurrence-range-dto';

/**
 * A Graph `patternedRecurrence`, as Orbit reads it.
 */
export interface GraphRecurrenceDto {
  readonly pattern: GraphRecurrencePatternDto;
  readonly range: GraphRecurrenceRangeDto;
}
