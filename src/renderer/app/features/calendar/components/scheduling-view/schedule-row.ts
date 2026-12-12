import type { ScheduleBlock } from './schedule-block';

/**
 * One person's row in the scheduling view.
 */
export interface ScheduleRow {
  readonly email: string;
  readonly label: string;
  readonly isOptional: boolean;
  /** Their times can't be seen: drawn as unknown, never as free. */
  readonly isUnknown: boolean;
  readonly blocks: ReadonlyArray<ScheduleBlock>;
  /** The hours they work, shown on the user's clock, when their service says. */
  readonly workingHours: string;
  /** The parts of the row outside their working hours. */
  readonly offHours: ReadonlyArray<ScheduleBlock>;
}
