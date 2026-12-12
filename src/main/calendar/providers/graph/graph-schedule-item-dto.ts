import type { GraphDateTimeDto } from './graph-date-time-dto';

/**
 * One time in a Graph `scheduleInformation`: when, and how the person shows (`busy`, `tentative`,
 * `oof`, `workingElsewhere`, `free`).
 */
export interface GraphScheduleItemDto {
  readonly status?: string | null | undefined;
  readonly start: GraphDateTimeDto;
  readonly end: GraphDateTimeDto;
}
