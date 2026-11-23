/**
 * A mailbox (folder) on an IMAP server.
 */
export interface ImapMailbox {
  readonly path: string;
  readonly name: string;
  /** The mailbox it sits in, or empty at the top. */
  readonly parentPath: string;
  /** Its special use, as `\Sent`, `\Trash` or `\Inbox`, when the server (or its name) says. */
  readonly specialUse: string | undefined;
  /** A mailbox that only holds others (`\Noselect`). */
  readonly isContainerOnly: boolean;
  readonly messages: number;
  readonly unseen: number;
}
