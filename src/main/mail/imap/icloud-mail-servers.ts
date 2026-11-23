import { guessMailServers } from '@shared/mail/known-mail-servers';
import type { MailServerSettings } from '@shared/mail/mail-server-settings';

/**
 * iCloud Mail's servers for an Apple Account. An @icloud.com, @me.com or @mac.com address signs in
 * to IMAP with the part before the @; an Apple Account with another address signs in with all of it.
 * @param email The Apple Account's email.
 * @returns Returns the settings.
 */
export function iCloudMailServers(email: string): MailServerSettings {
  const guessed: MailServerSettings = guessMailServers(email).settings;
  if (guessed.imap.host === 'imap.mail.me.com') {
    return guessed;
  }
  const iCloud: MailServerSettings = guessMailServers('someone@icloud.com').settings;
  return { ...iCloud, imapUsername: email.trim(), smtpUsername: email.trim() };
}
