import { describe, expect, it } from 'vitest';

import { isBarePath } from './is-bare-path';

describe('isBarePath', (): void => {
  it('draws pop-ups and sign-in windows without strips', (): void => {
    expect(isBarePath('/popup')).toBe(true);
    expect(isBarePath('/browser/sign-in-window')).toBe(true);
  });

  it('draws every part with its strips', (): void => {
    expect(isBarePath('/browser')).toBe(false);
    expect(isBarePath('/popups-of-mail')).toBe(false);
  });
});
