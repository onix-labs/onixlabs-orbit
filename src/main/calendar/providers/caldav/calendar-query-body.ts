import { formatIcsDateTime } from '@shared/calendar/ical/format-ics-date-time';
import { zonedParts } from '@shared/calendar/time/zoned-parts';

import type { SyncWindow } from '../sync-window';
import { escapeXml } from './escape-xml';

/**
 * The REPORT body that asks a CalDAV calendar for its events in a window (RFC 4791 calendar-query),
 * and for a search, only those whose title holds every word: a `text-match` on SUMMARY for each,
 * with the default collation every server must offer (`i;ascii-casemap`, section 7.5.1), so it
 * matches anywhere in the title, ignoring the case of English letters.
 * @param window The window.
 * @param words The words a search wants in the title; none for every event.
 * @returns Returns the XML.
 */
export function calendarQueryBody(window: SyncWindow, words: ReadonlyArray<string> = []): string {
  const start: string = formatIcsDateTime(zonedParts(window.start, 'UTC'), true);
  const end: string = formatIcsDateTime(zonedParts(window.end, 'UTC'), true);
  const matches: string = words
    .map(
      (word: string): string =>
        `<c:prop-filter name="SUMMARY"><c:text-match>${escapeXml(word)}</c:text-match></c:prop-filter>`,
    )
    .join('');
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<c:calendar-query xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">' +
    '<d:prop><d:getetag/><c:calendar-data/></d:prop>' +
    '<c:filter><c:comp-filter name="VCALENDAR"><c:comp-filter name="VEVENT">' +
    `<c:time-range start="${start}" end="${end}"/>${matches}` +
    '</c:comp-filter></c:comp-filter></c:filter></c:calendar-query>'
  );
}
