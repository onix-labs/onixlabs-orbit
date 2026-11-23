import type { MailServerSettings } from '@shared/mail/mail-server-settings';

import { ImapFlowSession } from './imap-flow-session';
import { MailServerCheck } from './mail-server-check';
import { NodemailerSmtpSender } from './nodemailer-smtp-sender';

/**
 * {@link MailServerCheck} against the real servers: lists the mailboxes, then asks the SMTP server
 * to accept the sign-in.
 */
export class LiveMailServerCheck extends MailServerCheck {
  public async check(settings: MailServerSettings, password: string): Promise<void> {
    const secret: () => Promise<string> = async (): Promise<string> => Promise.resolve(password);
    const session: ImapFlowSession = new ImapFlowSession(
      settings.imap,
      settings.imapUsername,
      secret,
      settings.allowsUnencrypted,
    );
    try {
      await session.mailboxes();
    } finally {
      await session.close();
    }
    await new NodemailerSmtpSender(settings.smtp, settings.smtpUsername, secret, settings.allowsUnencrypted).verify();
  }
}
