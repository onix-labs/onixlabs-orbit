import { describe, expect, it } from 'vitest';

import { ConnectionSecurity } from './connection-security';
import { guessMailServers } from './known-mail-servers';

describe('guessMailServers', (): void => {
  it('knows iCloud’s servers, and that its IMAP name is the part before the @', (): void => {
    const { settings, isKnown } = guessMailServers('ada@icloud.com');
    expect(isKnown).toBe(true);
    expect(settings).toMatchObject({
      imap: { host: 'imap.mail.me.com', port: 993, security: ConnectionSecurity.Tls },
      smtp: { host: 'smtp.mail.me.com', port: 587, security: ConnectionSecurity.StartTls },
      imapUsername: 'ada',
      smtpUsername: 'ada@icloud.com',
    });
  });

  it('guesses the usual names for anyone else, always encrypted', (): void => {
    const { settings, isKnown } = guessMailServers('grace@example.org');
    expect(isKnown).toBe(false);
    expect(settings.imap).toEqual({ host: 'imap.example.org', port: 993, security: ConnectionSecurity.Tls });
    expect(settings.smtp.security).not.toBe(ConnectionSecurity.None);
    expect(settings.allowsUnencrypted).toBe(false);
  });
});
