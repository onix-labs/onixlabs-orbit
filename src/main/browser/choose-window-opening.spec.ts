import { describe, expect, it } from 'vitest';

import { chooseWindowOpening } from './choose-window-opening';
import { WindowOpening } from './window-opening';

describe('chooseWindowOpening', (): void => {
  it('opens a sized pop-up as a sign-in window that keeps its opener', (): void => {
    expect(chooseWindowOpening('https://accounts.google.com/o/oauth2', 'new-window')).toBe(WindowOpening.SignInWindow);
  });

  it('opens a blank pop-up the page fills in as a sign-in window', (): void => {
    expect(chooseWindowOpening('about:blank', 'foreground-tab')).toBe(WindowOpening.SignInWindow);
    expect(chooseWindowOpening('', 'new-window')).toBe(WindowOpening.SignInWindow);
  });

  it('opens a link with a target as a tab', (): void => {
    expect(chooseWindowOpening('https://example.com/', 'foreground-tab')).toBe(WindowOpening.Tab);
    expect(chooseWindowOpening('https://example.com/', 'default')).toBe(WindowOpening.Tab);
  });

  it('opens a Command-clicked link behind the current tab', (): void => {
    expect(chooseWindowOpening('https://example.com/', 'background-tab')).toBe(WindowOpening.BackgroundTab);
  });

  it('refuses anything that is not a web address', (): void => {
    expect(chooseWindowOpening('file:///etc/passwd', 'new-window')).toBe(WindowOpening.Refuse);
    expect(chooseWindowOpening('javascript:alert(1)', 'foreground-tab')).toBe(WindowOpening.Refuse);
  });
});
