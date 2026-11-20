import { describe, expect, it } from 'vitest';

import { safeFileName } from './safe-file-name';

describe('safeFileName', (): void => {
  it.each([
    ['Plan: Q4/Q1?', 'Plan- Q4-Q1-'],
    ['../../etc/passwd', '-..-etc-passwd'],
    ['...', 'Untitled'],
    ['CON', '_CON'],
    ['  Trip   notes  ', 'Trip notes'],
  ])('turns %s into %s', (name: string, expected: string): void => {
    expect(safeFileName(name)).toBe(expected);
  });
});
