import { describe, expect, it } from 'vitest';

import { formatBytes } from './format-bytes';

describe('formatBytes', (): void => {
  it('writes small sizes in bytes', (): void => {
    expect(formatBytes(0)).toBe('0 bytes');
    expect(formatBytes(1)).toBe('1 byte');
    expect(formatBytes(999)).toBe('999 bytes');
  });

  it('writes larger sizes in the biggest unit that fits', (): void => {
    expect(formatBytes(1000)).toBe('1 KB');
    expect(formatBytes(1_500_000)).toBe('1.5 MB');
    expect(formatBytes(42_000_000)).toBe('42 MB');
    expect(formatBytes(12_400_000_000)).toBe('12 GB');
  });
});
