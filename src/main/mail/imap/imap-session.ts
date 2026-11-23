import type { ImapFolderState } from './imap-folder-state';
import type { ImapItem } from './imap-item';
import type { ImapListing } from './imap-listing';
import type { ImapMailbox } from './imap-mailbox';
import type { ImapSearch } from './imap-search';

/**
 * What the IMAP provider needs of a connection to the server, so it can be tested without one.
 * Every listing is bounded; nothing a server sends is trusted to be small.
 */
export abstract class ImapSession {
  /** Every mailbox, with its counts. */
  public abstract mailboxes(): Promise<ReadonlyArray<ImapMailbox>>;

  public abstract state(path: string): Promise<ImapFolderState>;

  /**
   * The newest messages of a mailbox, newest first.
   * @param path The mailbox.
   * @param count The most to list.
   * @param belowUid Only UIDs below this one, for older mail.
   */
  public abstract newest(path: string, count: number, belowUid?: number): Promise<ImapListing>;

  /**
   * Messages matching a search, newest first.
   * @param path The mailbox.
   * @param search What to look for.
   * @param count The most to list.
   */
  public abstract search(path: string, search: ImapSearch, count: number): Promise<ImapListing>;

  /**
   * One message's envelope, as a listing gives it.
   * @returns Returns `undefined` when it is gone.
   */
  public abstract item(path: string, uid: number): Promise<ImapItem | undefined>;

  /**
   * A message's whole source, up to a size.
   * @returns Returns `undefined` when it is gone, or larger than the limit.
   */
  public abstract source(path: string, uid: number, maxBytes: number): Promise<Uint8Array | undefined>;

  /** Puts a flag on messages, or takes it off. */
  public abstract setFlag(path: string, uids: ReadonlyArray<number>, flag: string, isOn: boolean): Promise<void>;

  /**
   * Moves messages to another mailbox.
   * @returns Returns each message's UID there, where the server says (UIDPLUS).
   */
  public abstract move(
    path: string,
    uids: ReadonlyArray<number>,
    destination: string,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uids: ReadonlyMap<number, number> }>;

  /** Deletes messages for good. */
  public abstract expunge(path: string, uids: ReadonlyArray<number>): Promise<void>;

  /**
   * Adds a message to a mailbox, as Sent and Drafts keep them.
   * @returns Returns its UIDVALIDITY and UID there, where the server says.
   */
  public abstract append(
    path: string,
    raw: Uint8Array,
    flags: ReadonlyArray<string>,
  ): Promise<{ readonly uidValidity: string | undefined; readonly uid: number | undefined }>;

  public abstract createMailbox(path: string): Promise<void>;
  public abstract renameMailbox(path: string, newPath: string): Promise<void>;
  public abstract deleteMailbox(path: string): Promise<void>;

  /** The separator between a mailbox and the ones inside it, as the server uses. */
  public abstract delimiter(): Promise<string>;

  /**
   * Waits for the inbox to change (IMAP IDLE), calling back each time, until stopped.
   * @param onChange What to do when it changes.
   * @returns Returns a function that stops it.
   */
  public abstract watchInbox(onChange: () => void): () => void;

  public abstract close(): Promise<void>;
}
