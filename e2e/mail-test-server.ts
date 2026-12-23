import { type ChildProcess, spawn, spawnSync } from 'node:child_process';
import { chown, mkdir, mkdtemp, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { connect, createServer, type Server, type Socket } from 'node:net';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { type SentMail, SmtpTestServer } from './smtp-test-server';

/** The `mail` user and group of the container's Debian, which Dovecot reads the mailbox as. */
const mailUser: number = 8;

async function freePort(): Promise<number> {
  const server: Server = createServer();
  await new Promise<void>((resolve: () => void): void => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const address: AddressInfo | string | null = server.address();
  await new Promise<void>((resolve: () => void): void => {
    server.close((): void => {
      resolve();
    });
  });
  return typeof address === 'object' && address !== null ? address.port : 0;
}

async function isAnswering(port: number): Promise<boolean> {
  return new Promise<boolean>((resolve: (isUp: boolean) => void): void => {
    const socket: Socket = connect(port, '127.0.0.1');
    socket.once('data', (): void => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', (): void => {
      resolve(false);
    });
  });
}

/**
 * A mail account on real servers of its own, for the end-to-end tests: Dovecot for reading (IMAP)
 * and {@link SmtpTestServer} for sending, on this machine only. Mail sent to the account's own
 * address arrives in its inbox. It runs in the end-to-end container, which has Dovecot installed.
 */
export class MailTestServer {
  public readonly email: string = 'ada@orbit.test';
  public readonly password: string = 'a-test-password';

  private delivered: number = 0;

  private constructor(
    private readonly folder: string,
    private readonly dovecot: ChildProcess,
    public readonly imapPort: number,
    private smtp: SmtpTestServer | undefined,
  ) {}

  /** Whether Dovecot is installed, as it is in the container. */
  public static isAvailable(): boolean {
    return spawnSync('dovecot', ['--version']).status === 0;
  }

  public static async start(): Promise<MailTestServer> {
    const folder: string = await mkdtemp(join(tmpdir(), 'orbit-mail-'));
    const port: number = await freePort();
    const maildir: string = join(folder, 'mail');
    await chown(folder, mailUser, mailUser);
    for (const part of ['', 'new', 'cur', 'tmp']) {
      await mkdir(join(maildir, part), { recursive: true });
      await chown(join(maildir, part), mailUser, mailUser);
    }
    const settings: string = join(folder, 'dovecot.conf');
    await writeFile(
      settings,
      `base_dir = ${folder}/run
log_path = ${folder}/dovecot.log
protocols = imap
listen = 127.0.0.1
ssl = no
disable_plaintext_auth = no
first_valid_uid = 1
mail_location = maildir:${maildir}
passdb {
  driver = static
  args = password=a-test-password
}
userdb {
  driver = static
  args = uid=${String(mailUser)} gid=${String(mailUser)} home=${folder}
}
service imap-login {
  inet_listener imap {
    port = ${String(port)}
  }
  inet_listener imaps {
    port = 0
  }
}
namespace inbox {
  inbox = yes
  separator = /
  mailbox Drafts {
    auto = subscribe
    special_use = \\Drafts
  }
  mailbox Sent {
    auto = subscribe
    special_use = \\Sent
  }
  mailbox Junk {
    auto = subscribe
    special_use = \\Junk
  }
  mailbox Trash {
    auto = subscribe
    special_use = \\Trash
  }
  mailbox Archive {
    auto = subscribe
    special_use = \\Archive
  }
}
`,
    );
    const dovecot: ChildProcess = spawn('dovecot', ['-F', '-c', settings], { stdio: 'ignore' });
    const server: MailTestServer = new MailTestServer(folder, dovecot, port, undefined);
    server.smtp = await SmtpTestServer.start(server.email, server.password, async (mail: SentMail): Promise<void> => {
      if (mail.to.includes(server.email)) {
        await server.deliver(mail.raw);
      }
    });
    const deadline: number = Date.now() + 15_000;
    while (!(await isAnswering(port))) {
      if (Date.now() > deadline) {
        const log: string = await readFile(join(folder, 'dovecot.log'), 'utf8').catch((): string => 'no log');
        await server.stop();
        throw new Error(`Dovecot never answered: ${log}`);
      }
      await new Promise<void>((resolve: () => void): void => {
        setTimeout(resolve, 100);
      });
    }
    return server;
  }

  public get smtpPort(): number {
    return this.smtp?.port ?? 0;
  }

  /** What was sent through the account, oldest first. */
  public get sent(): ReadonlyArray<SentMail> {
    return this.smtp?.sent ?? [];
  }

  /**
   * Puts a message in the inbox, as mail arriving does; a client waiting on it hears at once.
   * @param raw The whole message, headers and all.
   */
  public async deliver(raw: string): Promise<void> {
    this.delivered += 1;
    const name: string = `${String(Date.now())}.${String(this.delivered)}.orbit`;
    const arriving: string = join(this.folder, 'mail', 'tmp', name);
    await writeFile(arriving, raw);
    await chown(arriving, mailUser, mailUser);
    await rename(arriving, join(this.folder, 'mail', 'new', name));
  }

  /** The messages in a mailbox, as the server keeps them. */
  public async messagesIn(mailbox: string): Promise<ReadonlyArray<string>> {
    const folder: string = join(this.folder, 'mail', mailbox === 'INBOX' ? '' : `.${mailbox}`);
    const messages: Array<string> = [];
    for (const part of ['new', 'cur']) {
      for (const name of await readdir(join(folder, part)).catch((): Array<string> => [])) {
        messages.push(await readFile(join(folder, part, name), 'utf8'));
      }
    }
    return messages;
  }

  /** The keywords a mailbox's messages have carried, such as `$Phishing`. */
  public async keywordsIn(mailbox: string): Promise<string> {
    return readFile(join(this.folder, 'mail', `.${mailbox}`, 'dovecot-keywords'), 'utf8').catch((): string => '');
  }

  public async stop(): Promise<void> {
    await this.smtp?.stop();
    const isGone: Promise<void> = new Promise<void>((resolve: () => void): void => {
      this.dovecot.once('exit', resolve);
    });
    if (this.dovecot.exitCode === null) {
      this.dovecot.kill();
      await isGone;
    }
    await rm(this.folder, { recursive: true, force: true });
  }
}
