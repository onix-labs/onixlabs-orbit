import { describe, expect, it } from 'vitest';

import { readLimit } from './read-limit';

describe('readLimit', (): void => {
  it('reads an empty field as no limit', (): void => {
    expect(readLimit('  ')).toBeUndefined();
  });

  it('reads a number above zero', (): void => {
    expect(readLimit('2.5')).toBe(2.5);
  });

  it('refuses zero, negatives and words', (): void => {
    expect(readLimit('0')).toBeNaN();
    expect(readLimit('-1')).toBeNaN();
    expect(readLimit('lots')).toBeNaN();
  });
});
