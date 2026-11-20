import { describe, expect, it } from 'vitest';

import { escapeIcsText } from './escape-ics-text';
import { foldIcsLine } from './fold-ics-line';
import type { IcsComponent } from './ics-component';
import { IcsParseError } from './ics-parse-error';
import { parseIcs } from './parse-ics';
import { parseIcsContentLine } from './parse-ics-content-line';
import { parseIcsDuration } from './parse-ics-duration';
import { formatIcsDuration } from './format-ics-duration';
import { serializeIcs } from './serialize-ics';
import { unescapeIcsText } from './unescape-ics-text';

describe('iCalendar text', (): void => {
  it('reads quoted parameters holding separators', (): void => {
    expect(parseIcsContentLine('ATTENDEE;CN="Lee, Sam";PARTSTAT=ACCEPTED:mailto:sam@example.com')).toEqual({
      name: 'ATTENDEE',
      parameters: { CN: 'Lee, Sam', PARTSTAT: 'ACCEPTED' },
      value: 'mailto:sam@example.com',
    });
    expect(parseIcsContentLine('DESCRIPTION:Time: 09:00')?.value).toBe('Time: 09:00');
  });

  it('unfolds lines and nests blocks', (): void => {
    const roots: ReadonlyArray<IcsComponent> = parseIcs(
      'BEGIN:VCALENDAR\r\nBEGIN:VEVENT\r\nSUMMARY:A very long\r\n  title\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n',
    );
    expect(roots).toHaveLength(1);
    expect(roots[0]?.components[0]?.properties[0]?.value).toBe('A very long title');
  });

  it('refuses blocks that do not nest', (): void => {
    expect((): ReadonlyArray<IcsComponent> => parseIcs('BEGIN:VCALENDAR\nEND:VEVENT\n')).toThrow(IcsParseError);
    expect((): ReadonlyArray<IcsComponent> => parseIcs('BEGIN:VCALENDAR\n')).toThrow(IcsParseError);
  });

  it('escapes and unescapes text', (): void => {
    const text: string = 'Bring: pens, paper; and\nbiscuits \\o/';
    expect(escapeIcsText(text)).toBe('Bring: pens\\, paper\\; and\\nbiscuits \\\\o/');
    expect(unescapeIcsText(escapeIcsText(text))).toBe(text);
  });

  it('folds at 75 octets without splitting a character', (): void => {
    const line: string = `SUMMARY:${'é'.repeat(60)}`;
    const folded: string = foldIcsLine(line);
    for (const part of folded.split('\r\n')) {
      expect(encodeURIComponent(part).replace(/%[0-9A-F]{2}/g, 'x').length).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, '')).toBe(line);
  });

  it('writes what it reads', (): void => {
    const component: IcsComponent = {
      name: 'VCALENDAR',
      properties: [{ name: 'VERSION', parameters: {}, value: '2.0' }],
      components: [
        { name: 'VEVENT', properties: [{ name: 'X-NOTE', parameters: { CN: 'a;b' }, value: 'x' }], components: [] },
      ],
    };
    expect(parseIcs(serializeIcs(component))).toEqual([component]);
  });

  it('reads and writes durations', (): void => {
    expect(parseIcsDuration('-PT15M')).toBe(-900);
    expect(parseIcsDuration('P1DT2H')).toBe(93_600);
    expect(parseIcsDuration('P2W')).toBe(1_209_600);
    expect(parseIcsDuration('nonsense')).toBeUndefined();
    expect(formatIcsDuration(-900)).toBe('-PT15M');
    expect(formatIcsDuration(86_400)).toBe('P1D');
  });
});
