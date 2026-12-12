import { describe, expect, it } from 'vitest';

import { fillTemplate } from './fill-template';

describe('fillTemplate', (): void => {
  const now: Date = new Date(2026, 11, 12, 9, 5);

  it('fills in the date, the day written out and the time', (): void => {
    expect(fillTemplate('# {{today}}\n\n{{date}} at {{ time }}', now, 'en-GB')).toMatch(
      /^# Saturday,? 12 December 2026\n\n2026-12-12 at 09:05$/,
    );
  });

  it('leaves other braces alone', (): void => {
    expect(fillTemplate('{{name}} and {date}', now, 'en-GB')).toBe('{{name}} and {date}');
  });
});
