import { escapeXml } from './escape-xml';

/**
 * The REPORT body that fetches named CalDAV objects whole (RFC 4791 calendar-multiget).
 * @param hrefs The objects' paths, as the server named them.
 * @returns Returns the XML.
 */
export function calendarMultigetBody(hrefs: ReadonlyArray<string>): string {
  return (
    '<?xml version="1.0" encoding="utf-8"?>' +
    '<c:calendar-multiget xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">' +
    '<d:prop><d:getetag/><c:calendar-data/></d:prop>' +
    hrefs.map((href: string): string => `<d:href>${escapeXml(href)}</d:href>`).join('') +
    '</c:calendar-multiget>'
  );
}
