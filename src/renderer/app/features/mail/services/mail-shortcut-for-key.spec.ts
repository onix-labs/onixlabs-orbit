import { describe, expect, it } from 'vitest';

import { MailShortcut } from './mail-shortcut';
import { mailShortcutForKey } from './mail-shortcut-for-key';

describe('mailShortcutForKey', (): void => {
  it('maps the mail keys', (): void => {
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'j' }))).toBe(MailShortcut.Next);
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: '#', shiftKey: true }))).toBe(MailShortcut.Delete);
  });

  it('leaves keys with modifiers alone', (): void => {
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'r', metaKey: true }))).toBeUndefined();
    expect(mailShortcutForKey(new KeyboardEvent('keydown', { key: 'R', shiftKey: true }))).toBeUndefined();
  });
});
