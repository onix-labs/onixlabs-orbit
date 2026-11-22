import { describe, expect, it } from 'vitest';

import { findInPageOptions } from './find-in-page-options';

describe('findInPageOptions', (): void => {
  it('starts a new find session for new text', (): void => {
    expect(findInPageOptions(true, false)).toEqual({ forward: true, findNext: true });
  });

  it('moves forwards within the session on Enter', (): void => {
    expect(findInPageOptions(true, true)).toEqual({ forward: true, findNext: false });
  });

  it('moves backwards within the session on Shift-Enter', (): void => {
    expect(findInPageOptions(false, true)).toEqual({ forward: false, findNext: false });
  });
});
