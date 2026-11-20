/**
 * Reads the UID of the first event in an iCalendar invitation, so the same invitation seen in mail
 * and in the calendar is recognised as one thing. Unfolds continued lines first (RFC 5545 3.1).
 * @param ics The invitation's text.
 * @returns Returns the UID, or `undefined` when there is none.
 */
export function parseIcsUid(ics: string): string | undefined {
  const unfolded: string = ics.replace(/\r?\n[ \t]/g, '');
  let inEvent: boolean = false;
  for (const line of unfolded.split(/\r?\n/)) {
    const upper: string = line.toUpperCase();
    if (upper === 'BEGIN:VEVENT') {
      inEvent = true;
    } else if (upper === 'END:VEVENT') {
      inEvent = false;
    } else if (inEvent && /^UID[;:]/i.test(line)) {
      const uid: string = line.slice(line.indexOf(':') + 1).trim();
      return uid === '' ? undefined : uid;
    }
  }
  return undefined;
}
