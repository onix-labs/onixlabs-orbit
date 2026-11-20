import type { RecurrenceFrequency } from '@shared/calendar/models/recurrence-frequency';

/**
 * A repeat an agent can ask for: how often, and when it stops.
 */
export interface SimpleRepeat {
  readonly frequency: RecurrenceFrequency;
  readonly interval: number;
  readonly count?: number | undefined;
  readonly until?: string | undefined;
}
