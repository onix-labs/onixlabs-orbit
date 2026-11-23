import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { ServerEndpoint } from '@shared/mail/server-endpoint';
import { type AddressInfo, createServer, type Server, type Socket } from 'node:net';
import { createServer as createTlsServer, type Server as TlsServer } from 'node:tls';
import { afterEach, describe, expect, it } from 'vitest';

import { untrustedCertificate } from '../../testing/untrusted-certificate';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import { ImapFlowSession } from './imap-flow-session';
import { MailServerCertificateError } from './mail-server-certificate-error';
import { NodemailerSmtpSender } from './nodemailer-smtp-sender';

/** What a pretend server heard, to show the password never reached it. */
interface Heard {
  connections: number;
  secured: number;
  readonly lines: Array<string>;
}

/** Every connection the pretend servers took, closed after each test. */
const openSockets: Array<Socket> = [];

const password: () => Promise<string> = async (): Promise<string> => Promise.resolve('correct horse battery');

function portOf(server: Server | TlsServer): number {
  const address: AddressInfo | string | null = server.address();
  if (address === null || typeof address === 'string') {
    throw new Error('The server has no port.');
  }
  return address.port;
}

async function listen(server: Server | TlsServer): Promise<number> {
  await new Promise<void>((resolve: () => void): void => {
    server.listen(0, '127.0.0.1', resolve);
  });
  return portOf(server);
}

function endpoint(port: number, security: ConnectionSecurity): ServerEndpoint {
  return { host: '127.0.0.1', port, security };
}

/**
 * Talks plain IMAP and never offers STARTTLS, as a server (or someone in the way) stripping it does.
 */
function strippingImapServer(heard: Heard): Server {
  return createServer((socket: Socket): void => {
    openSockets.push(socket);
    heard.connections++;
    socket.write('* OK [CAPABILITY IMAP4rev1 AUTH=PLAIN LOGIN] ready\r\n');
    socket.on('data', (data: Buffer): void => {
      for (const line of data
        .toString('utf8')
        .split('\r\n')
        .filter((each: string): boolean => each !== '')) {
        heard.lines.push(line);
        const [tag, command] = line.split(' ');
        if (command?.toUpperCase() === 'CAPABILITY') {
          socket.write(`* CAPABILITY IMAP4rev1 AUTH=PLAIN LOGIN\r\n${tag ?? '*'} OK done\r\n`);
        } else if (command?.toUpperCase() === 'LOGOUT') {
          socket.end(`* BYE\r\n${tag ?? '*'} OK bye\r\n`);
        } else {
          socket.write(`${tag ?? '*'} BAD no\r\n`);
        }
      }
    });
    socket.on('error', (): void => undefined);
  });
}

/** Talks plain SMTP and never offers STARTTLS. */
function strippingSmtpServer(heard: Heard): Server {
  return createServer((socket: Socket): void => {
    openSockets.push(socket);
    heard.connections++;
    socket.write('220 mail.example ESMTP\r\n');
    socket.on('data', (data: Buffer): void => {
      for (const line of data
        .toString('utf8')
        .split('\r\n')
        .filter((each: string): boolean => each !== '')) {
        heard.lines.push(line);
        if (/^(EHLO|HELO)/i.test(line)) {
          socket.write('250-mail.example\r\n250 AUTH PLAIN LOGIN\r\n');
        } else if (/^QUIT/i.test(line)) {
          socket.end('221 bye\r\n');
        } else {
          socket.write('502 no\r\n');
        }
      }
    });
    socket.on('error', (): void => undefined);
  });
}

/**
 * Signs in, then says its one message is enormous, recording whether its body is asked for.
 */
function boastfulImapServer(heard: Heard): Server {
  return createServer((socket: Socket): void => {
    openSockets.push(socket);
    heard.connections++;
    socket.write('* OK [CAPABILITY IMAP4rev1] ready\r\n');
    socket.on('data', (data: Buffer): void => {
      for (const line of data
        .toString('utf8')
        .split('\r\n')
        .filter((each: string): boolean => each !== '')) {
        heard.lines.push(line);
        const [tag = '*', command = '', ...rest] = line.split(' ');
        const verb: string = command.toUpperCase();
        if (verb === 'LOGIN') {
          socket.write(`${tag} OK [CAPABILITY IMAP4rev1] signed in\r\n`);
        } else if (verb === 'CAPABILITY') {
          socket.write(`* CAPABILITY IMAP4rev1\r\n${tag} OK done\r\n`);
        } else if (verb === 'LIST') {
          socket.write(`* LIST () "/" INBOX\r\n${tag} OK listed\r\n`);
        } else if (verb === 'SELECT' || verb === 'EXAMINE') {
          socket.write(
            `* 1 EXISTS\r\n* OK [UIDVALIDITY 7] ok\r\n* OK [UIDNEXT 2] ok\r\n* FLAGS (\\Seen)\r\n${tag} OK [READ-WRITE] selected\r\n`,
          );
        } else if (verb === 'UID' && rest[0]?.toUpperCase() === 'FETCH') {
          if (/BODY|RFC822\)|RFC822 /i.test(rest.join(' ').replace(/RFC822\.SIZE/gi, ''))) {
            heard.lines.push('ASKED FOR THE BODY');
          }
          socket.write(`* 1 FETCH (UID 1 RFC822.SIZE 4000000000)\r\n${tag} OK done\r\n`);
        } else if (verb === 'LOGOUT') {
          socket.end(`* BYE\r\n${tag} OK bye\r\n`);
        } else {
          socket.write(`${tag} BAD no\r\n`);
        }
      }
    });
    socket.on('error', (): void => undefined);
  });
}

function untrustedServer(heard: Heard): TlsServer {
  const server: TlsServer = createTlsServer(untrustedCertificate, (socket: Socket): void => {
    openSockets.push(socket);
    heard.secured++;
    socket.on('data', (data: Buffer): void => {
      heard.lines.push(data.toString('utf8'));
    });
  });
  server.on('connection', (): void => {
    heard.connections++;
  });
  server.on('tlsClientError', (): void => undefined);
  return server;
}

function heardPassword(heard: Heard): boolean {
  return heard.lines.some((line: string): boolean => /LOGIN|AUTH|correct horse|Y29ycmVjdCBob3Jz/i.test(line));
}

describe('a hostile mail server', (): void => {
  const servers: Array<Server | TlsServer> = [];

  afterEach(async (): Promise<void> => {
    for (const socket of openSockets.splice(0)) {
      socket.destroy();
    }
    for (const server of servers.splice(0)) {
      await new Promise<void>((resolve: () => void): void => {
        server.close((): void => {
          resolve();
        });
      });
    }
  });

  async function start(server: Server | TlsServer): Promise<number> {
    servers.push(server);
    return listen(server);
  }

  it('IMAP: stops at a certificate that can’t be trusted, before signing in', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(untrustedServer(heard));
    const session: ImapFlowSession = new ImapFlowSession(
      endpoint(port, ConnectionSecurity.Tls),
      'ada',
      password,
      false,
    );
    await expect(session.mailboxes()).rejects.toBeInstanceOf(MailServerCertificateError);
    expect(heard.connections).toBe(1);
    expect(heard.secured).toBe(0);
    expect(heardPassword(heard)).toBe(false);
  });

  it('IMAP: won’t sign in when STARTTLS is taken away', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(strippingImapServer(heard));
    const session: ImapFlowSession = new ImapFlowSession(
      endpoint(port, ConnectionSecurity.StartTls),
      'ada',
      password,
      false,
    );
    await expect(session.mailboxes()).rejects.toBeInstanceOf(Error);
    expect(heard.connections).toBe(1);
    expect(heardPassword(heard)).toBe(false);
  });

  it('IMAP: won’t connect without encryption unless the user insisted', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(strippingImapServer(heard));
    const session: ImapFlowSession = new ImapFlowSession(
      endpoint(port, ConnectionSecurity.None),
      'ada',
      password,
      false,
    );
    await expect(session.mailboxes()).rejects.toBeInstanceOf(MailUnsupportedError);
    expect(heard.connections).toBe(0);
  });

  it('IMAP: won’t download a message the server says is too large', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(boastfulImapServer(heard));
    const session: ImapFlowSession = new ImapFlowSession(
      endpoint(port, ConnectionSecurity.None),
      'ada',
      password,
      true,
    );
    await expect(session.source('INBOX', 1, 30 * 1024 * 1024)).resolves.toBeUndefined();
    expect(heard.lines).toContain('6 UID FETCH 1 (RFC822.SIZE UID)');
    expect(heard.lines).not.toContain('ASKED FOR THE BODY');
    await session.close();
  });

  it('SMTP: stops at a certificate that can’t be trusted, before signing in', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(untrustedServer(heard));
    const sender: NodemailerSmtpSender = new NodemailerSmtpSender(
      endpoint(port, ConnectionSecurity.Tls),
      'ada',
      password,
      false,
    );
    await expect(sender.verify()).rejects.toBeInstanceOf(MailServerCertificateError);
    expect(heard.secured).toBe(0);
    expect(heardPassword(heard)).toBe(false);
  });

  it('SMTP: won’t sign in when STARTTLS is taken away', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(strippingSmtpServer(heard));
    const sender: NodemailerSmtpSender = new NodemailerSmtpSender(
      endpoint(port, ConnectionSecurity.StartTls),
      'ada',
      password,
      false,
    );
    await expect(sender.verify()).rejects.toBeInstanceOf(Error);
    expect(heard.connections).toBe(1);
    expect(heardPassword(heard)).toBe(false);
  });

  it('SMTP: won’t send without encryption unless the user insisted', async (): Promise<void> => {
    const heard: Heard = { connections: 0, secured: 0, lines: [] };
    const port: number = await start(strippingSmtpServer(heard));
    const sender: NodemailerSmtpSender = new NodemailerSmtpSender(
      endpoint(port, ConnectionSecurity.None),
      'ada',
      password,
      false,
    );
    await expect(sender.send('ada@example.com', ['grace@example.org'], 'Subject: Hi\r\n\r\nHi')).rejects.toBeInstanceOf(
      MailUnsupportedError,
    );
    expect(heard.connections).toBe(0);
  });
});
