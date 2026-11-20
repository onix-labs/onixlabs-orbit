import { describe, expect, it } from 'vitest';

import { parseIcsUid } from './parse-ics-uid';

describe('parseIcsUid', (): void => {
  it('reads the event UID, unfolding long lines', (): void => {
    const ics: string = [
      'BEGIN:VCALENDAR',
      'UID:not-this-one',
      'BEGIN:VEVENT',
      'UID:040000008200E00074C5B7101A82E0080000000',
      ' 0ABCDEF@example.com',
      'SUMMARY:Design sync',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');
    expect(parseIcsUid(ics)).toBe('040000008200E00074C5B7101A82E00800000000ABCDEF@example.com');
  });

  it('answers undefined when there is no event', (): void => {
    expect(parseIcsUid('BEGIN:VCALENDAR\nEND:VCALENDAR')).toBeUndefined();
  });
});
