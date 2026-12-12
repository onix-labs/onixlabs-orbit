/**
 * The VEVENT properties Orbit writes itself. Anything else in an event read from a server is kept
 * as it was when Orbit writes the event back.
 */
export const managedIcsProperties: ReadonlySet<string> = new Set<string>([
  'UID',
  'DTSTAMP',
  'DTSTART',
  'DTEND',
  'DURATION',
  'SUMMARY',
  'LOCATION',
  'DESCRIPTION',
  'URL',
  'RRULE',
  'EXDATE',
  'RDATE',
  'RECURRENCE-ID',
  'ORGANIZER',
  'ATTENDEE',
  'SEQUENCE',
  'STATUS',
  'LAST-MODIFIED',
  'X-MICROSOFT-SKYPETEAMSMEETINGURL',
  'TRANSP',
  'CLASS',
  'X-MICROSOFT-CDO-BUSYSTATUS',
  'CATEGORIES',
]);
