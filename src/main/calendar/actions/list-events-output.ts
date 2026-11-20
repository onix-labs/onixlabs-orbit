import type { ActionEvent } from './action-event';

/**
 * The answer of `calendar.list-events`.
 */
export interface ListEventsOutput {
  readonly timeZone: string;
  readonly events: ReadonlyArray<ActionEvent>;
  readonly isTruncated: boolean;
}
