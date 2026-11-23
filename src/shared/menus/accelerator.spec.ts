import { describe, expect, it } from 'vitest';

import {
  acceleratorOfKeyPress,
  describeAccelerator,
  isUsableAccelerator,
  type KeyPress,
  normalizeAccelerator,
} from './accelerator';

describe('normalizeAccelerator', (): void => {
  it('spells a shortcut one way, so two spellings of it compare equal', (): void => {
    expect(normalizeAccelerator('CmdOrCtrl+Shift+T', 'darwin')).toBe('Shift+Cmd+T');
    expect(normalizeAccelerator('Shift+Command+t', 'darwin')).toBe('Shift+Cmd+T');
    expect(normalizeAccelerator('CmdOrCtrl+Shift+T', 'linux')).toBe('Ctrl+Shift+T');
    expect(normalizeAccelerator('CmdOrCtrl+Plus', 'darwin')).toBe('Cmd+Plus');
    expect(normalizeAccelerator('Alt+CmdOrCtrl+[', 'darwin')).toBe('Alt+Cmd+[');
  });

  it('refuses what isn’t a shortcut', (): void => {
    expect(normalizeAccelerator('Cmd+', 'darwin')).toBeUndefined();
    expect(normalizeAccelerator('Hyper+T', 'darwin')).toBeUndefined();
    expect(normalizeAccelerator('Cmd+Banana', 'darwin')).toBeUndefined();
  });
});

describe('isUsableAccelerator', (): void => {
  it('wants ⌘, ⌃ or ⌥ (or a function key), so typing is never taken', (): void => {
    expect(isUsableAccelerator('Cmd+K', 'darwin')).toBe(true);
    expect(isUsableAccelerator('F5', 'darwin')).toBe(true);
    expect(isUsableAccelerator('Shift+K', 'darwin')).toBe(false);
    expect(isUsableAccelerator('K', 'darwin')).toBe(false);
  });
});

describe('acceleratorOfKeyPress', (): void => {
  it('turns a key press into a shortcut by the key’s place on the keyboard', (): void => {
    const press: KeyPress = { key: 'Ï', code: 'KeyJ', metaKey: true, ctrlKey: false, altKey: true, shiftKey: false };
    expect(acceleratorOfKeyPress(press, 'darwin')).toBe('Alt+Cmd+J');
    expect(acceleratorOfKeyPress({ ...press, code: 'MetaLeft' }, 'darwin')).toBeUndefined();
  });
});

describe('describeAccelerator', (): void => {
  it('shows a shortcut as the platform does', (): void => {
    expect(describeAccelerator('CmdOrCtrl+Shift+T', 'darwin')).toBe('⇧⌘T');
    expect(describeAccelerator('CmdOrCtrl+Shift+T', 'win32')).toBe('Ctrl+Shift+T');
  });
});
