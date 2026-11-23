import type { GraphEventDto } from './graph-event-dto';
import type { GraphRecurrenceDto } from './graph-recurrence-dto';

/**
 * A Graph series master with its repeat, which the event DTO leaves out.
 */
export interface GraphSeries {
  readonly master: GraphEventDto;
  readonly recurrence?: GraphRecurrenceDto | undefined;
}
