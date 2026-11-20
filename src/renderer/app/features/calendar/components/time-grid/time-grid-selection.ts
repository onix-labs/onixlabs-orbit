/**
 * A span the user dragged out to make a new event (ISO instants, or dates for all-day).
 */
export interface TimeGridSelection {
  readonly start: string;
  readonly end: string;
  readonly isAllDay: boolean;
}
