import { describe, expect, it } from 'vitest';

import { describeDue } from './describe-due';

describe('describeDue', (): void => {
  const today: string = '2026-11-20';

  it('names nearby days', (): void => {
    expect(describeDue({ date: today, time: '17:00' }, today)).toBe('Today 17:00');
    expect(describeDue({ date: '2026-11-21' }, today)).toBe('Tomorrow');
    expect(describeDue({ date: '2026-11-19' }, today)).toBe('Yesterday');
    expect(describeDue({ date: '2026-11-24' }, today)).toBe('Tue');
  });

  it('dates the rest, with the year when it differs', (): void => {
    expect(describeDue({ date: '2026-12-25' }, today)).toBe('Fri 25 Dec');
    expect(describeDue({ date: '2027-01-03' }, today)).toBe('3 Jan 2027');
  });
});
