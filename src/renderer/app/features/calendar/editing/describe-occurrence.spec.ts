import { describe, expect, it } from 'vitest';

import { sampleOccurrence } from '../../../../../testing/sample-occurrence';
import { formatTime } from '../layout/format-time';
import { describeOccurrence } from './describe-occurrence';

describe('describeOccurrence', (): void => {
  it('writes the title, the day and times, the place and the meeting link, a line each', (): void => {
    const text: string = describeOccurrence(
      sampleOccurrence({ location: 'Dishoom', onlineMeetingUrl: 'https://meet.example/abc' }),
      'UTC',
    );
    const lines: ReadonlyArray<string> = text.split('\n');

    expect(lines).toHaveLength(4);
    expect(lines[0]).toBe('Lunch');
    expect(lines[1]).toContain('2026');
    expect(lines[1]).toContain(formatTime(Date.parse('2026-12-11T12:00:00Z'), 'UTC'));
    expect(lines[1]).toContain(formatTime(Date.parse('2026-12-11T13:00:00Z'), 'UTC'));
    expect(lines.slice(2)).toEqual(['Dishoom', 'https://meet.example/abc']);
  });

  it('gives an all-day event over several days its first and last day', (): void => {
    const text: string = describeOccurrence(
      sampleOccurrence({ isAllDay: true, start: '2026-12-24', end: '2026-12-27' }),
      'UTC',
    );

    expect(text.split('\n')).toHaveLength(2);
    expect(text).toContain('24');
    expect(text).toContain('26');
    expect(text).not.toContain('27');
  });
});
