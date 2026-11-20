import type { CalendarColor } from '../models/calendar-color';

/**
 * Subscribes to a calendar published at a webcal or https address.
 */
export interface SubscribeRequest {
  readonly url: string;
  /** The name to show; the feed's own name when empty. */
  readonly name: string;
  readonly color: CalendarColor;
}
