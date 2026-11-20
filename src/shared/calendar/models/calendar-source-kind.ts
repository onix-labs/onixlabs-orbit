/**
 * Where a calendar's events live.
 */
export enum CalendarSourceKind {
  /** In Orbit's own database only. Always available, and works offline. */
  Local = 'local',
  /** A Microsoft account's calendar, through Microsoft Graph. */
  Microsoft = 'microsoft',
  /** A Google calendar, through the Google Calendar API. */
  Google = 'google',
  /** An iCloud calendar, through CalDAV. */
  ICloud = 'icloud',
  /** A read-only calendar published at a webcal or https address. */
  Subscribed = 'subscribed',
}
