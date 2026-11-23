import type { MailServerSettings } from '@shared/mail/mail-server-settings';

/**
 * Signs in to an account's IMAP and SMTP servers once, to tell whether its settings and password
 * work before anything is kept.
 */
export abstract class MailServerCheck {
  /**
   * @param settings The servers.
   * @param password The password.
   * @throws ImapSignInRefusedError, MailServerCertificateError, NetworkError or MailUnsupportedError.
   */
  public abstract check(settings: MailServerSettings, password: string): Promise<void>;
}
