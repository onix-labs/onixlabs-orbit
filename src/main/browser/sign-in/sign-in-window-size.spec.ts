import { describe, expect, it } from 'vitest';

import type { ChildWindowOptions } from '../../windows/child-window-options';
import { signInWindowSize } from './sign-in-window-size';

describe('signInWindowSize', (): void => {
  const parent: Electron.Rectangle = { x: 100, y: 100, width: 1200, height: 800 };

  it('opens at the size the page asked for, plus the address strip, centred', (): void => {
    expect(signInWindowSize(parent, 500, 600, 40, '#fff')).toEqual({
      x: 450,
      y: 153,
      width: 500,
      height: 640,
      backgroundColor: '#fff',
    });
  });

  it('keeps an odd size within reason', (): void => {
    const size: ChildWindowOptions = signInWindowSize(parent, 10, 99_999, 40, '#fff');
    expect(size.width).toBe(320);
    expect(size.height).toBe(1040);
  });
});
