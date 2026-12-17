import { describe, expect, it } from 'vitest';

import { hasGrantedScope } from './has-granted-scope';

describe('hasGrantedScope', (): void => {
  it('finds a Graph scope named with its resource, whatever its case', (): void => {
    const granted: string =
      'openid profile https://graph.microsoft.com/Calendars.ReadWrite https://graph.microsoft.com/mailboxsettings.readwrite';

    expect(hasGrantedScope(granted, 'MailboxSettings.ReadWrite')).toBe(true);
  });

  it('finds a scope named alone', (): void => {
    expect(hasGrantedScope('Mail.ReadWrite MailboxSettings.ReadWrite', 'MailboxSettings.ReadWrite')).toBe(true);
  });

  it('does not take a narrower scope for the one asked about', (): void => {
    expect(hasGrantedScope('MailboxSettings.Read Mail.ReadWrite', 'MailboxSettings.ReadWrite')).toBe(false);
  });

  it('finds a Google scope named in full', (): void => {
    const granted: string = 'openid https://mail.google.com/ https://www.googleapis.com/auth/gmail.settings.basic';

    expect(hasGrantedScope(granted, 'https://www.googleapis.com/auth/gmail.settings.basic')).toBe(true);
    expect(hasGrantedScope(granted, 'https://mail.google.com/')).toBe(true);
  });

  it('does not take the full Gmail scope for its settings scope', (): void => {
    expect(
      hasGrantedScope('openid https://mail.google.com/', 'https://www.googleapis.com/auth/gmail.settings.basic'),
    ).toBe(false);
  });

  it('says no when nothing was recorded', (): void => {
    expect(hasGrantedScope('', 'MailboxSettings.ReadWrite')).toBe(false);
  });
});
