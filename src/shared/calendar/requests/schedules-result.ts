import type { BusyBlock } from '../models/busy-block';
import type { PersonSchedule } from '../models/person-schedule';
import type { FreeSlot } from './free-slot';

/**
 * Everyone's free and busy times over the span, and the next times that suit everyone who can be
 * seen and is needed, inside working hours.
 */
export interface SchedulesResult {
  readonly mine: ReadonlyArray<BusyBlock>;
  readonly people: ReadonlyArray<PersonSchedule>;
  readonly suggestions: ReadonlyArray<FreeSlot>;
}
