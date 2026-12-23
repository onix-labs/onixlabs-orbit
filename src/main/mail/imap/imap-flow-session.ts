import { ConnectionSecurity } from '@shared/mail/connection-security';
import type { MailAddress } from '@shared/mail/mail-address';
import type { ServerEndpoint } from '@shared/mail/server-endpoint';
import {
  type FetchMessageObject,
  ImapFlow,
  type ImapFlowOptions,
  type ListResponse,
  type MailboxLockObject,
  type MessageAddressObject,
  type MessageStructureObject,
  type SearchObject,
  type StatusObject,
} from 'imapflow';

import { NetworkError } from '../../net/network-error';
import { MailUnsupportedError } from '../errors/mail-unsupported-error';
import type { ImapFolderState } from './imap-folder-state';
import type { ImapItem } from './imap-item';
import type { ImapListing } from './imap-listing';
import type { ImapMailbox } from './imap-mailbox';
import type { ImapSearch } from './imap-search';
import { ImapSession } from './imap-session';
import { ImapSignInRefusedError } from './imap-sign-in-refused-error';
import { MailServerCertificateError } from './mail-server-certificate-error';

/** The most mailboxes read from one account. */
const mostMailboxes: number = 1000;
/** The start of each message fetched for its preview. */
const headBytes: number = 2048;
/** No command takes longer; a stalled server must not hold a sync for ever. */
const socketTimeoutMilliseconds: number = 60_000;
const connectTimeoutMilliseconds: number = 30_000;

// Node's names for a certificate that doesn't match or can't be trusted.
const certificateCodes: ReadonlySet<string> = new Set<string>([
  'ERR_TLS_CERT_ALTNAME_INVALID',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'CERT_HAS_EXPIRED',
  'CERT_UNTRUSTED',
]);

function addressOf(address: MessageAddressObject | undefined): MailAddress {
  return { name: address?.name ?? '', address: address?.address ?? '' };
}

function dateOf(value: Date | string | undefined): string {
  const date: Date = value instanceof Date ? value : new Date(value ?? 0);
  return Number.isNaN(date.getTime()) ? new Date(0).toISOString() : date.toISOString();
}

// A part shown as a file, rather than the text and the pictures in it.
function hasFiles(part: MessageStructureObject | undefined): boolean {
  if (part === undefined) {
    return false;
  }
  if (part.disposition?.toLowerCase() === 'attachment') {
    return true;
  }
  return (part.childNodes ?? []).some(hasFiles);
}

function headerOf(headers: Buffer | undefined, name: string): string {
  const text: string = headers?.toString('utf8') ?? '';
  const match: RegExpExecArray | null = new RegExp(`^${name}:([^\\r\\n]*(?:\\r?\\n[ \\t][^\\r\\n]*)*)`, 'im').exec(
    text,
  );
  return (match?.[1] ?? '').replace(/\r?\n[ \t]/g, ' ').trim();
}

/**
 * {@link ImapSession} over ImapFlow: one connection per account, opened when first needed and again
 * when it drops. Always encrypted (TLS, or STARTTLS that must succeed) unless the user insisted on
 * a server that isn't; certificates are always checked. A refused sign-in, a certificate that
 * doesn't match and a lost connection each become an error of their own.
 */
export class ImapFlowSession extends ImapSession {
  private client: ImapFlow | undefined = undefined;
  private connecting: Promise<ImapFlow> | undefined = undefined;
  private separator: string = '/';

  public constructor(
    private readonly endpoint: ServerEndpoint,
    private readonly username: string,
    private readonly password: () => Promise<string>,
    private readonly allowsUnencrypted: boolean,
    private readonly onRefused: () => void = (): void => undefined,
  ) {
    super();
  }

  public async mailboxes(): Promise<ReadonlyArray<ImapMailbox>> {
    const client: ImapFlow = await this.connection();
    const listed: ReadonlyArray<ListResponse> = (
      await this.guard(async (): Promise<ReadonlyArray<ListResponse>> =>
        client.list({ statusQuery: { messages: true, unseen: true } }),
      )
    ).slice(0, mostMailboxes);
    this.separator = listed[0]?.delimiter ?? this.separator;
    return listed.map((mailbox: ListResponse): ImapMailbox => ({
      path: mailbox.path,
      name: mailbox.name,
      parentPath: mailbox.parentPath,
      specialUse: mailbox.specialUse,
      isContainerOnly: mailbox.flags.has('\\Noselect') || mailbox.flags.has('\\NonExistent'),
      messages: Math.max(0, mailbox.status?.messages ?? 0),
      unseen: Math.max(0, mailbox.status?.unseen ?? 0),
    }));
  }

  public async state(path: string): Promise<ImapFolderState> {
    const client: ImapFlow = await this.connection();
    const status: StatusObject | false = await this.guard(async (): Promise<StatusObject | false> => {
      // A server may answer STATUS on the open mailbox from what this connection was last told
      // (RFC 3501, 6.3.10), hiding new mail. A NOOP brings the connection up to date first.
      if (client.mailbox !== false && client.mailbox.path.toUpperCase() === path.toUpperCase()) {
        await client.noop();
      }
      return client.status(path, { messages: true, uidNext: true, uidValidity: true, highestModseq: true });
    });
    if (status === false) {
      throw new MailUnsupportedError('That folder is not on the server any more.');
    }
    return {
      uidValidity: String(status.uidValidity ?? 0n),
      uidNext: status.uidNext ?? 0,
      messages: status.messages ?? 0,
      highestModseq: status.highestModseq === undefined ? undefined : String(status.highestModseq),
    };
  }

  public async newest(path: string, count: number, belowUid?: number): Promise<ImapListing> {
    return this.inMailbox(path, async (client: ImapFlow, uidValidity: string): Promise<ImapListing> => {
      const found: Array<number> | false | undefined = await client.search(
        belowUid === undefined ? { all: true } : { uid: `1:${String(Math.max(1, belowUid - 1))}` },
        { uid: true },
      );
      const uids: ReadonlyArray<number> = (Array.isArray(found) ? found : [])
        .filter((uid: number): boolean => belowUid === undefined || uid < belowUid)
        .sort((a: number, b: number): number => b - a)
        .slice(0, count);
      return { uidValidity, items: await this.items(client, uids) };
    });
  }

  public async search(path: string, search: ImapSearch, count: number): Promise<ImapListing> {
    return this.inMailbox(path, async (client: ImapFlow, uidValidity: string): Promise<ImapListing> => {
      const query: SearchObject = {
        ...(search.text === undefined || search.text === '' ? {} : { text: search.text }),
        ...(search.from === undefined ? {} : { from: search.from }),
        ...(search.to === undefined ? {} : { to: search.to }),
        ...(search.isUnread === true ? { seen: false } : {}),
        ...(search.isFlagged === true ? { flagged: true } : {}),
        ...(search.since === undefined ? {} : { since: search.since }),
        ...(search.before === undefined ? {} : { before: search.before }),
      };
      const found: Array<number> | false | undefined = await client.search(
        Object.keys(query).length === 0 ? { all: true } : query,
        { uid: true },
      );
      const uids: ReadonlyArray<number> = (Array.isArray(found) ? found : [])
        .sort((a: number, b: number): number => b - a)
        .slice(0, count);
      return { uidValidity, items: await this.items(client, uids) };
    });
  }

  public async item(path: string, uid: number): Promise<ImapItem | undefined> {
    return this.inMailbox(path, async (client: ImapFlow): Promise<ImapItem | undefined> => {
      const items: ReadonlyArray<ImapItem> = await this.items(client, [uid]);
      return items.find((item: ImapItem): boolean => item.uid === uid);
    });
  }

  public async source(path: string, uid: number, maxBytes: number): Promise<Uint8Array | undefined> {
    return this.inMailbox(path, async (client: ImapFlow): Promise<Uint8Array | undefined> => {
      const sized: FetchMessageObject | false = await client.fetchOne(String(uid), { size: true }, { uid: true });
      if (sized === false || (sized.size ?? 0) > maxBytes) {
        return undefined;
      }
      const fetched: FetchMessageObject | false = await client.fetchOne(
        String(uid),
        { source: { start: 0, maxLength: maxBytes } },
        { uid: true },
      );
      return fetched === false || fetched.source === undefined ? undefined : new Uint8Array(fetched.source);
    });
  }

  public async setFlag(path: string, uids: ReadonlyArray<number>, flag: string, isOn: boolean): Promise<void> {
    if (uids.length === 0) {
      return;
    }
    await this.inMailbox(path, async (client: ImapFlow): Promise<void> => {
      const range: string = uids.join(',');
      await (isOn
        ? client.messageFlagsAdd(range, [flag], { uid: true })
        : client.messageFlagsRemove(range, [flag], { uid: true }));
    });
  }

  public async move(
    path: string,
    uids: ReadonlyArray<number>,
    destination: string,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uids: ReadonlyMap<number, number> }> {
    return this.inMailbox(
      path,
      async (
        client: ImapFlow,
      ): Promise<{ readonly uidValidity: string | undefined; readonly uids: ReadonlyMap<number, number> }> => {
        const moved: Awaited<ReturnType<ImapFlow['messageMove']>> = await client.messageMove(
          uids.join(','),
          destination,
          { uid: true },
        );
        if (moved === false) {
          return { uidValidity: undefined, uids: new Map<number, number>() };
        }
        return {
          uidValidity: moved.uidValidity === undefined ? undefined : String(moved.uidValidity),
          uids: moved.uidMap ?? new Map<number, number>(),
        };
      },
    );
  }

  public async expunge(path: string, uids: ReadonlyArray<number>): Promise<void> {
    if (uids.length === 0) {
      return;
    }
    await this.inMailbox(path, async (client: ImapFlow): Promise<void> => {
      await client.messageDelete(uids.join(','), { uid: true });
    });
  }

  public async append(
    path: string,
    raw: Uint8Array,
    flags: ReadonlyArray<string>,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uid: number | undefined }> {
    const client: ImapFlow = await this.connection();
    const appended: Awaited<ReturnType<ImapFlow['append']>> = await this.guard(
      async (): Promise<Awaited<ReturnType<ImapFlow['append']>>> => client.append(path, Buffer.from(raw), [...flags]),
    );
    return appended === false
      ? { uidValidity: undefined, uid: undefined }
      : {
          uidValidity: appended.uidValidity === undefined ? undefined : String(appended.uidValidity),
          uid: appended.uid,
        };
  }

  public async createMailbox(path: string): Promise<void> {
    const client: ImapFlow = await this.connection();
    await this.guard(async (): Promise<unknown> => client.mailboxCreate(path));
  }

  public async renameMailbox(path: string, newPath: string): Promise<void> {
    const client: ImapFlow = await this.connection();
    await this.guard(async (): Promise<unknown> => client.mailboxRename(path, newPath));
  }

  public async deleteMailbox(path: string): Promise<void> {
    const client: ImapFlow = await this.connection();
    await this.guard(async (): Promise<unknown> => client.mailboxDelete(path));
  }

  public async delimiter(): Promise<string> {
    if (this.client === undefined) {
      await this.mailboxes();
    }
    return this.separator;
  }

  // A connection of its own, idling on the inbox, so a sync never waits behind it.
  public watchInbox(onChange: () => void): () => void {
    const watch: { isStopped: boolean; watcher: ImapFlow | undefined } = { isStopped: false, watcher: undefined };
    // Read through a call: the loop's awaits let the stop function change it meanwhile.
    const isStopped: () => boolean = (): boolean => watch.isStopped;
    void (async (): Promise<void> => {
      while (!isStopped()) {
        try {
          const watcher: ImapFlow = await this.open(false);
          watch.watcher = watcher;
          watcher.on('exists', (): void => {
            onChange();
          });
          watcher.on('expunge', (): void => {
            onChange();
          });
          const lock: MailboxLockObject = await watcher.getMailboxLock('INBOX');
          try {
            while (!isStopped() && watcher.usable) {
              await watcher.idle();
            }
          } finally {
            lock.release();
          }
        } catch {
          // Lost, or never reached: try again in a minute; the timed checks go on meanwhile.
        }
        await watch.watcher?.logout().catch((): undefined => undefined);
        watch.watcher = undefined;
        if (!isStopped()) {
          await new Promise<void>((resolve: () => void): void => {
            setTimeout(resolve, 60_000).unref();
          });
        }
      }
    })();
    return (): void => {
      watch.isStopped = true;
      void watch.watcher?.logout().catch((): undefined => undefined);
    };
  }

  public async close(): Promise<void> {
    const client: ImapFlow | undefined = this.client;
    this.client = undefined;
    await client?.logout().catch((): undefined => undefined);
  }

  private async items(client: ImapFlow, uids: ReadonlyArray<number>): Promise<ReadonlyArray<ImapItem>> {
    if (uids.length === 0) {
      return [];
    }
    const fetched: ReadonlyArray<FetchMessageObject> = await client.fetchAll(
      uids.join(','),
      {
        uid: true,
        flags: true,
        envelope: true,
        internalDate: true,
        bodyStructure: true,
        headers: ['references'],
        source: { start: 0, maxLength: headBytes },
      },
      { uid: true },
    );
    return fetched
      .map((message: FetchMessageObject): ImapItem => ({
        uid: message.uid,
        flags: message.flags ?? new Set<string>(),
        receivedAt: dateOf(message.internalDate ?? message.envelope?.date),
        subject: (message.envelope?.subject ?? '').slice(0, 4096),
        from: addressOf(message.envelope?.from?.[0]),
        to: (message.envelope?.to ?? []).slice(0, 500).map(addressOf),
        messageId: message.envelope?.messageId,
        inReplyTo: message.envelope?.inReplyTo,
        references: headerOf(message.headers, 'references').slice(0, 8192),
        hasAttachments: hasFiles(message.bodyStructure),
        head: new Uint8Array(message.source ?? Buffer.alloc(0)),
      }))
      .sort((a: ImapItem, b: ImapItem): number => b.uid - a.uid);
  }

  private async inMailbox<TResult>(
    path: string,
    run: (client: ImapFlow, uidValidity: string) => Promise<TResult>,
  ): Promise<TResult> {
    const client: ImapFlow = await this.connection();
    return this.guard(async (): Promise<TResult> => {
      const lock: MailboxLockObject = await client.getMailboxLock(path);
      try {
        const mailbox: ImapFlow['mailbox'] = client.mailbox;
        const uidValidity: string = mailbox === false ? '0' : String(mailbox.uidValidity);
        return await run(client, uidValidity);
      } finally {
        lock.release();
      }
    });
  }

  private async connection(): Promise<ImapFlow> {
    if (this.client?.usable === true) {
      return this.client;
    }
    this.connecting ??= this.open(true).finally((): void => {
      this.connecting = undefined;
    });
    this.client = await this.connecting;
    return this.client;
  }

  private async open(isMain: boolean): Promise<ImapFlow> {
    const security: ConnectionSecurity = this.endpoint.security;
    if (security === ConnectionSecurity.None && !this.allowsUnencrypted) {
      throw new MailUnsupportedError('This mail server isn’t encrypted, so Orbit won’t connect to it.');
    }
    const options: ImapFlowOptions = {
      host: this.endpoint.host,
      port: this.endpoint.port,
      secure: security === ConnectionSecurity.Tls,
      doSTARTTLS: security === ConnectionSecurity.None ? false : security === ConnectionSecurity.StartTls,
      auth: { user: this.username, pass: await this.password() },
      logger: false,
      disableAutoIdle: true,
      socketTimeout: socketTimeoutMilliseconds,
      connectionTimeout: connectTimeoutMilliseconds,
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
      clientInfo: { name: 'Orbit' },
    };
    const client: ImapFlow = new ImapFlow(options);
    client.on('error', (): void => {
      // Reported through the command that was running; the next one connects again.
      if (isMain && this.client === client) {
        this.client = undefined;
      }
    });
    await this.guard(async (): Promise<void> => client.connect());
    return client;
  }

  // What went wrong, in Orbit's terms: a refused sign-in, an untrusted certificate, or no connection.
  private async guard<TResult>(run: () => Promise<TResult>): Promise<TResult> {
    try {
      return await run();
    } catch (error: unknown) {
      throw this.translate(error);
    }
  }

  private translate(error: unknown): unknown {
    if (!(error instanceof Error)) {
      return error;
    }
    const code: unknown = Reflect.get(error, 'code');
    if (Reflect.get(error, 'authenticationFailed') === true) {
      this.onRefused();
      return new ImapSignInRefusedError({ cause: error });
    }
    if (typeof code === 'string' && certificateCodes.has(code)) {
      return new MailServerCertificateError({ cause: error });
    }
    if (Reflect.get(error, 'tlsFailed') === true) {
      return new MailUnsupportedError('The mail server wouldn’t encrypt the connection, so Orbit stopped.', {
        cause: error,
      });
    }
    const isConnection: boolean =
      typeof code === 'string' &&
      /^(ECONNREFUSED|ECONNRESET|ENOTFOUND|ETIMEDOUT|EHOSTUNREACH|ENETUNREACH|EAI_AGAIN|CONNECT_TIMEOUT|NoConnection|ETIMEOUT|EPIPE)$/.test(
        code,
      );
    return isConnection ? new NetworkError(`Couldn’t reach ${this.endpoint.host}.`, code === 'ETIMEDOUT') : error;
  }
}
