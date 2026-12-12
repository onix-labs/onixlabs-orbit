/**
 * The calendar's address query for a new event made from a message: the calendar reads it and
 * opens the event window with it.
 */
export interface NewEventQuery {
  readonly newEvent: '1';
  readonly title: string;
  readonly notes: string;
  readonly attendee: string;
  readonly attendeeName: string;
}
