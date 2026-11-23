import type { ImapFolderState } from '../mail/imap/imap-folder-state';
import type { ImapItem } from '../mail/imap/imap-item';
import type { ImapListing } from '../mail/imap/imap-listing';
import type { ImapMailbox } from '../mail/imap/imap-mailbox';
import type { ImapSearch } from '../mail/imap/imap-search';
import { ImapSession } from '../mail/imap/imap-session';

/** One message in a {@link FakeImapSession} mailbox. */
interface FakeMessage {
  item: ImapItem;
  readonly raw: Uint8Array;
}

/** One mailbox of a {@link FakeImapSession}. */
interface FakeMailbox {
  readonly path: string;
  readonly specialUse: string | undefined;
  readonly isContainerOnly: boolean;
  uidValidity: string;
  uidNext: number;
  readonly messages: Map<number, FakeMessage>;
}

function headerOf(raw: string, name: string): string | undefined {
  const match: RegExpExecArray | null = new RegExp(`^${name}:\\s*([^\\r\\n]*)`, 'im').exec(raw);
  return match?.[1]?.trim();
}

/**
 * An IMAP server in memory, for the IMAP provider's tests: mailboxes with UIDs and flags, and a log
 * of every command, so a test can tell what the provider asked for.
 */
export class FakeImapSession extends ImapSession {
  public readonly commands: Array<string> = [];
  public readonly appended: Array<{
    readonly path: string;
    readonly raw: string;
    readonly flags: ReadonlyArray<string>;
  }> = [];
  public hasUidPlus: boolean = true;
  public separator: string = '/';
  private readonly boxes: Map<string, FakeMailbox> = new Map<string, FakeMailbox>();
  private watcher: (() => void) | undefined = undefined;

  public addMailbox(path: string, specialUse?: string, isContainerOnly: boolean = false): void {
    this.boxes.set(path, {
      path,
      specialUse,
      isContainerOnly,
      uidValidity: '7',
      uidNext: 1,
      messages: new Map<number, FakeMessage>(),
    });
  }

  /**
   * Delivers a message to a mailbox.
   * @returns Returns its UID.
   */
  public deliver(path: string, raw: string, flags: ReadonlyArray<string> = [], receivedAt?: string): number {
    const box: FakeMailbox = this.box(path);
    const uid: number = box.uidNext++;
    box.messages.set(uid, {
      raw: Buffer.from(raw, 'utf8'),
      item: {
        uid,
        flags: new Set<string>(flags),
        receivedAt: receivedAt ?? new Date(Date.UTC(2026, 10, 1, 9, uid)).toISOString(),
        subject: headerOf(raw, 'Subject') ?? '',
        from: { name: '', address: (headerOf(raw, 'From') ?? '').replace(/^.*<|>.*$/g, '') },
        to: [],
        messageId: headerOf(raw, 'Message-ID'),
        inReplyTo: headerOf(raw, 'In-Reply-To'),
        references: headerOf(raw, 'References') ?? '',
        hasAttachments: /Content-Disposition:\s*attachment/i.test(raw),
        head: Buffer.from(raw.slice(0, 2048), 'utf8'),
      },
    });
    return uid;
  }

  /** Renumbers a mailbox, as a server does after it is rebuilt: every UID may mean another message. */
  public resetValidity(path: string): void {
    this.box(path).uidValidity = String(Number(this.box(path).uidValidity) + 1);
  }

  public flagsOf(path: string, uid: number): ReadonlySet<string> | undefined {
    return this.box(path).messages.get(uid)?.item.flags;
  }

  public uidsIn(path: string): ReadonlyArray<number> {
    return [...this.box(path).messages.keys()];
  }

  /** Says the inbox changed, as IDLE does. */
  public touchInbox(): void {
    this.watcher?.();
  }

  public async mailboxes(): Promise<ReadonlyArray<ImapMailbox>> {
    this.commands.push('LIST');
    return Promise.resolve(
      [...this.boxes.values()].map((box: FakeMailbox): ImapMailbox => {
        const at: number = box.path.lastIndexOf(this.separator);
        return {
          path: box.path,
          name: at < 0 ? box.path : box.path.slice(at + 1),
          parentPath: at < 0 ? '' : box.path.slice(0, at),
          specialUse: box.specialUse,
          isContainerOnly: box.isContainerOnly,
          messages: box.messages.size,
          unseen: [...box.messages.values()].filter(
            (message: FakeMessage): boolean => !message.item.flags.has('\\Seen'),
          ).length,
        };
      }),
    );
  }

  public async state(path: string): Promise<ImapFolderState> {
    this.commands.push(`STATUS ${path}`);
    const box: FakeMailbox = this.box(path);
    return Promise.resolve({
      uidValidity: box.uidValidity,
      uidNext: box.uidNext,
      messages: box.messages.size,
      highestModseq: undefined,
    });
  }

  public async newest(path: string, count: number, belowUid?: number): Promise<ImapListing> {
    this.commands.push(`FETCH ${path}`);
    const box: FakeMailbox = this.box(path);
    const items: ReadonlyArray<ImapItem> = [...box.messages.values()]
      .map((message: FakeMessage): ImapItem => message.item)
      .filter((item: ImapItem): boolean => belowUid === undefined || item.uid < belowUid)
      .sort((a: ImapItem, b: ImapItem): number => b.uid - a.uid)
      .slice(0, count);
    return Promise.resolve({ uidValidity: box.uidValidity, items });
  }

  public async search(path: string, search: ImapSearch, count: number): Promise<ImapListing> {
    this.commands.push(`SEARCH ${path} ${JSON.stringify(search)}`);
    const box: FakeMailbox = this.box(path);
    const items: ReadonlyArray<ImapItem> = [...box.messages.values()]
      .filter(
        (message: FakeMessage): boolean =>
          (search.text === undefined || Buffer.from(message.raw).toString('utf8').includes(search.text)) &&
          (search.isUnread !== true || !message.item.flags.has('\\Seen')) &&
          (search.before === undefined || new Date(message.item.receivedAt) < search.before),
      )
      .map((message: FakeMessage): ImapItem => message.item)
      .sort((a: ImapItem, b: ImapItem): number => b.uid - a.uid)
      .slice(0, count);
    return Promise.resolve({ uidValidity: box.uidValidity, items });
  }

  public async item(path: string, uid: number): Promise<ImapItem | undefined> {
    this.commands.push(`FETCH ${path} ${String(uid)} ENVELOPE`);
    return Promise.resolve(this.box(path).messages.get(uid)?.item);
  }

  public async source(path: string, uid: number, maxBytes: number): Promise<Uint8Array | undefined> {
    this.commands.push(`FETCH ${path} ${String(uid)} BODY[]`);
    const raw: Uint8Array | undefined = this.box(path).messages.get(uid)?.raw;
    return Promise.resolve(raw === undefined || raw.length > maxBytes ? undefined : raw);
  }

  public async setFlag(path: string, uids: ReadonlyArray<number>, flag: string, isOn: boolean): Promise<void> {
    this.commands.push(`STORE ${path} ${uids.join(',')} ${isOn ? '+' : '-'}${flag}`);
    for (const uid of uids) {
      const message: FakeMessage | undefined = this.box(path).messages.get(uid);
      if (message !== undefined) {
        const flags: Set<string> = new Set<string>(message.item.flags);
        if (isOn) {
          flags.add(flag);
        } else {
          flags.delete(flag);
        }
        message.item = { ...message.item, flags };
      }
    }
    await Promise.resolve();
  }

  public async move(
    path: string,
    uids: ReadonlyArray<number>,
    destination: string,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uids: ReadonlyMap<number, number> }> {
    this.commands.push(`MOVE ${path} ${uids.join(',')} ${destination}`);
    const from: FakeMailbox = this.box(path);
    const to: FakeMailbox = this.box(destination);
    const map: Map<number, number> = new Map<number, number>();
    for (const uid of uids) {
      const message: FakeMessage | undefined = from.messages.get(uid);
      if (message !== undefined) {
        from.messages.delete(uid);
        const newUid: number = to.uidNext++;
        to.messages.set(newUid, { raw: message.raw, item: { ...message.item, uid: newUid } });
        map.set(uid, newUid);
      }
    }
    return Promise.resolve(
      this.hasUidPlus ? { uidValidity: to.uidValidity, uids: map } : { uidValidity: undefined, uids: new Map() },
    );
  }

  public async expunge(path: string, uids: ReadonlyArray<number>): Promise<void> {
    this.commands.push(`EXPUNGE ${path} ${uids.join(',')}`);
    for (const uid of uids) {
      this.box(path).messages.delete(uid);
    }
    await Promise.resolve();
  }

  public async append(
    path: string,
    raw: Uint8Array,
    flags: ReadonlyArray<string>,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uid: number | undefined }> {
    this.commands.push(`APPEND ${path}`);
    const text: string = Buffer.from(raw).toString('utf8');
    this.appended.push({ path, raw: text, flags });
    const uid: number = this.deliver(path, text, flags);
    return Promise.resolve(
      this.hasUidPlus ? { uidValidity: this.box(path).uidValidity, uid } : { uidValidity: undefined, uid: undefined },
    );
  }

  public async createMailbox(path: string): Promise<void> {
    this.commands.push(`CREATE ${path}`);
    this.addMailbox(path, path === 'Archive' ? '\\Archive' : undefined);
    await Promise.resolve();
  }

  public async renameMailbox(path: string, newPath: string): Promise<void> {
    this.commands.push(`RENAME ${path} ${newPath}`);
    const box: FakeMailbox = this.box(path);
    this.boxes.delete(path);
    this.boxes.set(newPath, { ...box, path: newPath });
    await Promise.resolve();
  }

  public async deleteMailbox(path: string): Promise<void> {
    this.commands.push(`DELETE ${path}`);
    this.boxes.delete(path);
    await Promise.resolve();
  }

  public async delimiter(): Promise<string> {
    return Promise.resolve(this.separator);
  }

  public watchInbox(onChange: () => void): () => void {
    this.commands.push('IDLE');
    this.watcher = onChange;
    return (): void => {
      this.watcher = undefined;
    };
  }

  public async close(): Promise<void> {
    this.commands.push('LOGOUT');
    await Promise.resolve();
  }

  private box(path: string): FakeMailbox {
    const box: FakeMailbox | undefined = this.boxes.get(path);
    if (box === undefined) {
      throw new Error(`No mailbox ${path}.`);
    }
    return box;
  }
}
