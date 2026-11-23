import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { ServerEndpoint } from '@shared/mail/server-endpoint';
import { createTransport } from 'nodemailer';

import { NetworkError } from '../../net/network-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import { ImapSignInRefusedError } from './imap-sign-in-refused-error';
import { MailServerCertificateError } from './mail-server-certificate-error';
import { SmtpSender } from './smtp-sender';

/**
 * {@link SmtpSender} over Nodemailer: encrypted from the start (465) or by STARTTLS that must
 * succeed (587), unless the user insisted on a server that isn't; certificates are always checked.
 */
export class NodemailerSmtpSender extends SmtpSender {
  public constructor(
    private readonly endpoint: ServerEndpoint,
    private readonly username: string,
    private readonly password: () => Promise<string>,
    private readonly allowsUnencrypted: boolean,
    private readonly onRefused: () => void = (): void => undefined,
  ) {
    super();
  }

  public async send(from: string, to: ReadonlyArray<string>, raw: string): Promise<void> {
    const transport: ReturnType<typeof createTransport> = await this.transport();
    try {
      await transport.sendMail({ envelope: { from, to: [...to] }, raw });
    } catch (error: unknown) {
      throw this.translate(error);
    } finally {
      transport.close();
    }
  }

  public async verify(): Promise<void> {
    const transport: ReturnType<typeof createTransport> = await this.transport();
    try {
      await transport.verify();
    } catch (error: unknown) {
      throw this.translate(error);
    } finally {
      transport.close();
    }
  }

  private async transport(): Promise<ReturnType<typeof createTransport>> {
    const security: ConnectionSecurity = this.endpoint.security;
    if (security === ConnectionSecurity.None && !this.allowsUnencrypted) {
      throw new MailUnsupportedError('This mail server isn’t encrypted, so Orbit won’t send through it.');
    }
    return createTransport({
      host: this.endpoint.host,
      port: this.endpoint.port,
      secure: security === ConnectionSecurity.Tls,
      requireTLS: security === ConnectionSecurity.StartTls,
      ignoreTLS: security === ConnectionSecurity.None,
      auth: { user: this.username, pass: await this.password() },
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      connectionTimeout: 30_000,
      socketTimeout: 60_000,
    });
  }

  private translate(error: unknown): unknown {
    if (!(error instanceof Error)) {
      return error;
    }
    const code: unknown = Reflect.get(error, 'code');
    if (code === 'EAUTH') {
      this.onRefused();
      return new ImapSignInRefusedError({ cause: error });
    }
    // Nodemailer reports a socket error (ESOCKET) for these, with Node's reason in the message.
    const isCertificate: boolean =
      (typeof code === 'string' && /CERT|SELF_SIGNED|UNABLE_TO_VERIFY|ALTNAME/.test(code)) ||
      /certificate|self[- ]signed|altnames/i.test(error.message);
    if (isCertificate) {
      return new MailServerCertificateError({ cause: error });
    }
    if (code === 'ECONNECTION' || code === 'ETIMEDOUT' || code === 'EDNS' || code === 'ESOCKET') {
      return new NetworkError(`Couldn’t reach ${this.endpoint.host}.`, code === 'ETIMEDOUT');
    }
    return error;
  }
}
