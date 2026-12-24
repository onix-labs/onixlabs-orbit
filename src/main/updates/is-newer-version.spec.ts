import { describe, expect, it } from 'vitest';

import { isNewerVersion } from './is-newer-version';

describe('isNewerVersion', (): void => {
  it.each([
    ['0.1.1', '0.1.0'],
    ['0.10.0', '0.9.9'],
    ['1.0.0', '0.99.99'],
  ])('%s is newer than %s', (candidate: string, current: string): void => {
    expect(isNewerVersion(candidate, current)).toBe(true);
  });

  it.each([
    ['0.1.0', '0.1.0'],
    ['0.1.0', '0.1.1'],
    ['0.9.9', '0.10.0'],
    ['0.2.0', '0.2.0-beta.1'],
    ['0.2.0-beta.1', '0.1.0'],
    ['newest', '0.1.0'],
    ['1.0.0', 'unknown'],
  ])('%s is not newer than %s', (candidate: string, current: string): void => {
    expect(isNewerVersion(candidate, current)).toBe(false);
  });
});
