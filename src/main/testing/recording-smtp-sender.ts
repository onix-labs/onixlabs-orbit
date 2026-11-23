import { SmtpSender } from '../mail/imap/smtp-sender';

/**
 * An SMTP server that keeps what it is sent, for tests.
 */
export class RecordingSmtpSender extends SmtpSender {
  public readonly sent: Array<{ readonly from: string; readonly to: ReadonlyArray<string>; readonly raw: string }> = [];

  public async send(from: string, to: ReadonlyArray<string>, raw: string): Promise<void> {
    this.sent.push({ from, to, raw });
    await Promise.resolve();
  }

  public async verify(): Promise<void> {
    await Promise.resolve();
  }
}
