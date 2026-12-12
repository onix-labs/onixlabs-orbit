import type { IcsProperty } from './ics-property';

/**
 * Whether a VEVENT property holds the event's notes as HTML: Outlook's X-ALT-DESC or RFC 9073's
 * STYLED-DESCRIPTION, with FMTTYPE text/html. Orbit writes these itself from the event's formatted
 * notes, so the copy read from the server is never written back beside them.
 * @param property The property.
 * @returns Returns `true` when it does.
 */
export function isHtmlNotes(property: IcsProperty): boolean {
  return (
    (property.name === 'X-ALT-DESC' || property.name === 'STYLED-DESCRIPTION') &&
    (property.parameters['FMTTYPE'] ?? '').toLowerCase() === 'text/html'
  );
}
