import { formatIcsDateTime } from '@shared/calendar/ical/format-ics-date-time';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import type { SyncWindow } from '../sync-window';

/**
 * The REPORT body that asks a CalDAV calendar for its events in a window (RFC 4791 calendar-query).
 * @param window The window.
 * @returns Returns the XML.
 */
export function calendarQueryBody(window: SyncWindow): string {
  const start: string = formatIcsDateTime(zonedParts(window.start, 'UTC'), true);
  const end: string = formatIcsDateTime(zonedParts(window.end, 'UTC'), true);
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">' +
    '<d:prop><d:getetag/><c:calendar-data/></d:prop>' +
    '<c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT">' +
    `<c:time-range start="${start}" end="${end}"/>` +
    '</c:comp-filter></c:comp-filter></c:filter></c:calendar-query>'
  );
}
