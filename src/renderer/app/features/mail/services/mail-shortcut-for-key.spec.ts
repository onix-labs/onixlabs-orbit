import { describe, expect, it } from 'vitest';

import { MailShortcut } from './mail-shortcut';
import { mailShortcutForKey } from './mail-shortcut-for-key';

describe('mailShortcutForKey', (): void => {
  it('maps the mail keys', (): void => {
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'j' }))).toBe(MailShortcut.Next);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: '#', shiftKey: true }))).toBe(MailShortcut.Delete);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: '!', shiftKey: true }))).toBe(MailShortcut.Junk);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: '?', shiftKey: true }))).toBe(MailShortcut.Help);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'v' }))).toBe(MailShortcut.Move);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'z' }))).toBe(MailShortcut.Undo);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'Escape' }))).toBe(MailShortcut.ClearSelection);
  });

  it('selects every message with Command-A, or Ctrl-A', (): void => {
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'a', metaKey: true }))).toBe(MailShortcut.SelectAll);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true }))).toBe(MailShortcut.SelectAll);
  });

  it('leaves keys with modifiers alone', (): void => {
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'r', metaKey: true }))).toBeUndefined();
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'R', shiftKey: true }))).toBeUndefined();
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'z', metaKey: true }))).toBeUndefined();
  });
});
