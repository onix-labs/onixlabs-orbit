import { describe, expect, it } from 'vitest';

import { parseIconSizes } from './parse-icon-sizes';

describe('parseIconSizes', (): void => {
  it('reads one size or several', (): void => {
    expect(parseIconSizes('192x192')).toEqual([192]);
    expect(parseIconSizes(' 192x192   512X512 ')).toEqual([192, 512]);
  });

  it('reads nothing from no sizes, "any" or nonsense', (): void => {
    expect(parseIconSizes(undefined)).toEqual([]);
    expect(parseIconSizes('')).toEqual([]);
    expect(parseIconSizes('any')).toEqual([]);
    expect(parseIconSizes('big 192 x192 192x 1e3x1e3 -5x-5')).toEqual([]);
  });

  it('leaves out sizes that are not square, zero or huge', (): void => {
    expect(parseIconSizes('192x96 0x0 9999x9999 48x48')).toEqual([48]);
  });

  it('reads no more than sixteen sizes', (): void => {
    expect(parseIconSizes(Array.from({ length: 40 }, (): string => '16x16').join(' '))).toHaveLength(16);
  });
});
