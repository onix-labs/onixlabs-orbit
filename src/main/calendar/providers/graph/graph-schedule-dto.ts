import type { GraphScheduleErrorDto } from './graph-schedule-error-dto';
import type { GraphScheduleItemDto } from './graph-schedule-item-dto';
import type { GraphWorkingHoursDto } from './graph-working-hours-dto';

/**
 * One person in Graph's `getSchedule` answer. An `error` means their times can't be seen.
 */
export interface GraphScheduleDto {
  readonly scheduleId: string;
  readonly scheduleItems?: ReadonlyArray<GraphScheduleItemDto> | null | undefined;
  readonly workingHours?: GraphWorkingHoursDto | null | undefined;
  readonly error?: GraphScheduleErrorDto | null | undefined;
}
