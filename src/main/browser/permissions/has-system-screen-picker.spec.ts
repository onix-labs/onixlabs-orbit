import { describe, expect, it } from 'vitest';

import { hasSystemScreenPicker } from './has-system-screen-picker';

describe('hasSystemScreenPicker', (): void => {
  it('is there on macOS 15 and later only', (): void => {
    expect(hasSystemScreenPicker('darwin', '24.1.0')).toBe(true);
    expect(hasSystemScreenPicker('darwin', '25.6.0')).toBe(true);
    expect(hasSystemScreenPicker('darwin', '23.6.0')).toBe(false);
    expect(hasSystemScreenPicker('linux', '6.8.0')).toBe(false);
    expect(hasSystemScreenPicker('win32', '10.0.26100')).toBe(false);
  });
});
