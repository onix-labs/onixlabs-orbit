import { ColorScheme } from '@shared/models/color-scheme';
import { describe, expect, it } from 'vitest';

import { windowBackgroundFor } from './window-background-for';

describe('windowBackgroundFor', (): void => {
  it('follows Orbit’s scheme, and the system’s only when Orbit follows it', (): void => {
    expect(windowBackgroundFor(ColorScheme.Dark, false)).toBe('#212529');
    expect(windowBackgroundFor(ColorScheme.Light, true)).toBe('#d8dde2');
    expect(windowBackgroundFor(ColorScheme.System, true)).toBe('#212529');
    expect(windowBackgroundFor(ColorScheme.System, false)).toBe('#d8dde2');
  });
});
