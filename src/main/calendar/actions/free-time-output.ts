import type { FreeSlot } from '@shared/calendar/requests/free-slot';

/**
 * The answer of `calendar.find-free-time`.
 */
export interface FreeTimeOutput {
  readonly timeZone: string;
  readonly slots: ReadonlyArray<FreeSlot>;
}
