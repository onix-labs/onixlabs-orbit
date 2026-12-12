/**
 * A part of an event the user can change. An update tells the server only the parts that changed,
 * so whatever else the server keeps (categories, sensitivity, formatted notes, other reminders) is
 * never wiped by an edit made in Orbit.
 */
export enum EventField {
  Title = 'title',
  Location = 'location',
  /** The notes, and the meeting link Orbit writes into them. */
  Notes = 'notes',
  /** Start, end, all-day and zone. */
  Times = 'times',
  Attendees = 'attendees',
  Reminder = 'reminder',
  ShowAs = 'show-as',
  Privacy = 'privacy',
  Categories = 'categories',
  /** The event's own colour. */
  Color = 'color',
}
