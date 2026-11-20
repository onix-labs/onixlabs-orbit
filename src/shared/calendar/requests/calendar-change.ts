/**
 * Tells windows that calendars or events changed, so they fetch what they show again.
 */
export interface CalendarChange {
  readonly reason: string;
}
