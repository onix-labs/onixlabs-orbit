import { createServer, type Server, type Socket } from 'node:net';
import type { AddressInfo } from 'node:net';

/** A message the test server took, as it was sent. */
export interface SentMail {
  readonly from: string;
  readonly to: ReadonlyArray<string>;
  readonly raw: string;
}

/**
 * An SMTP server that takes mail from one signed-in user and hands it on, for the mail journeys:
 * enough of the protocol for a real mail client to send through, and no more.
 */
export class SmtpTestServer {
  private constructor(
    private readonly server: Server,
    public readonly port: number,
    /** What was sent through it, oldest first. */
    public readonly sent: ReadonlyArray<SentMail>,
  ) {}

  /**
   * @param username Who may sign in.
   * @param password With what.
   * @param deliver Takes each message sent.
   */
  public static async start(
    username: string,
    password: string,
    deliver: (mail: SentMail) => Promise<void>,
  ): Promise<SmtpTestServer> {
    const token: string = Buffer.from(`\u0000${username}\u0000${password}`).toString('base64');
    const sent: Array<SentMail> = [];
    const server: Server = createServer((socket: Socket): void => {
      serve(socket, token, async (mail: SentMail): Promise<void> => {
        sent.push(mail);
        await deliver(mail);
      });
    });
    await new Promise<void>((resolve: () => void): void => {
      server.listen(0, '127.0.0.1', resolve);
    });
    const address: AddressInfo | string | null = server.address();
    return new SmtpTestServer(server, typeof address === 'object' && address !== null ? address.port : 0, sent);
  }

  public async stop(): Promise<void> {
    await new Promise<void>((resolve: () => void): void => {
      this.server.close((): void => {
        resolve();
      });
    });
  }
}

function serve(socket: Socket, token: string, take: (mail: SentMail) => Promise<void>): void {
  const say = (line: string): void => {
    socket.write(`${line}\r\n`);
  };
  let from: string = '';
  let to: Array<string> = [];
  let isSignedIn: boolean = false;
  let isReadingData: boolean = false;
  let pending: string = '';

  const command = (line: string): void => {
    const verb: string = line.slice(0, 4).toUpperCase();
    if (verb === 'EHLO') {
      say('250-orbit.test');
      say('250 AUTH PLAIN');
    } else if (/^AUTH PLAIN /i.test(line)) {
      isSignedIn = line.slice('AUTH PLAIN '.length) === token;
      say(isSignedIn ? '235 Signed in' : '535 Wrong username or password');
    } else if (verb === 'QUIT') {
      say('221 Bye');
      socket.end();
    } else if (!isSignedIn) {
      say('530 Sign in first');
    } else if (verb === 'MAIL') {
      from = /<([^>]*)>/.exec(line)?.[1] ?? '';
      to = [];
      say('250 OK');
    } else if (verb === 'RCPT') {
      to.push(/<([^>]*)>/.exec(line)?.[1] ?? '');
      say('250 OK');
    } else if (verb === 'DATA') {
      isReadingData = true;
      say('354 Go on');
    } else {
      say('250 OK');
    }
  };

  socket.setEncoding('utf8');
  socket.on('error', (): void => {
    socket.destroy();
  });
  socket.on('data', (chunk: string): void => {
    pending += chunk;
    for (;;) {
      if (isReadingData) {
        const end: number = pending.indexOf('\r\n.\r\n');
        if (end < 0) {
          return;
        }
        // A line that starts with a dot is sent with another before it.
        const raw: string = `${pending.slice(0, end)}\r\n`.replace(/^\.\./gm, '.');
        pending = pending.slice(end + 5);
        isReadingData = false;
        void take({ from, to, raw }).then((): void => {
          say('250 Taken');
        });
        continue;
      }
      const end: number = pending.indexOf('\r\n');
      if (end < 0) {
        return;
      }
      const line: string = pending.slice(0, end);
      pending = pending.slice(end + 2);
      command(line);
    }
  });
  say('220 orbit.test');
}
