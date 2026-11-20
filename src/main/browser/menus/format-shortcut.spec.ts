import { describe, expect, it } from 'vitest';

import { formatShortcut } from './format-shortcut';

describe('formatShortcut', (): void => {
  it('uses the Mac’s symbols, modifiers in the Mac’s order', (): void => {
    expect(formatShortcut('CmdOrCtrl+Shift+T', 'darwin')).toBe('⇧⌘T');
    expect(formatShortcut('Alt+CmdOrCtrl+I', 'darwin')).toBe('⌥⌘I');
  });

  it('spells the shortcut out elsewhere', (): void => {
    expect(formatShortcut('CmdOrCtrl+Shift+T', 'win32')).toBe('Ctrl+Shift+T');
  });
});
