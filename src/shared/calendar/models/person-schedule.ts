import type { BusyBlock } from './busy-block';
import type { ScheduleStatus } from './schedule-status';
import type { WorkingHours } from './working-hours';

/**
 * One person's free and busy times over a span, or why they can't be seen.
 */
export interface PersonSchedule {
  readonly email: string;
  readonly status: ScheduleStatus;
  readonly busy: ReadonlyArray<BusyBlock>;
  readonly workingHours?: WorkingHours | undefined;
}
