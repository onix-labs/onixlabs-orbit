import { describe, expect, it } from 'vitest';

import { shiftInstant } from './shift-instant';

function shifted(iso: string, minutes: number, zone: string): string {
  return new Date(shiftInstant(Date.parse(iso), minutes, zone)).toISOString();
}

describe('shiftInstant', (): void => {
  it('moves an instant past midnight onto the next day', (): void => {
    expect(shifted('2026-11-16T22:30:00.000Z', 120, 'UTC')).toBe('2026-11-17T00:30:00.000Z');
  });

  it('moves back over midnight too', (): void => {
    expect(shifted('2026-11-17T00:30:00.000Z', -60, 'UTC')).toBe('2026-11-16T23:30:00.000Z');
  });

  it('keeps the wall clock across the spring change of the clocks', (): void => {
    // 09:00 GMT on Saturday 28 March is 09:00 BST on Sunday 29 March: 08:00 UTC.
    expect(shifted('2026-03-28T09:00:00.000Z', 1440, 'Europe/London')).toBe('2026-03-29T08:00:00.000Z');
  });

  it('keeps the wall clock across the autumn change of the clocks', (): void => {
    // 09:00 BST on Saturday 24 October is 09:00 GMT on Sunday 25 October.
    expect(shifted('2026-10-24T08:00:00.000Z', 1440, 'Europe/London')).toBe('2026-10-25T09:00:00.000Z');
  });
});
