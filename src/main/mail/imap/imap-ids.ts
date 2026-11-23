import { isMailFolderId } from '@shared/mail/is-mail-folder-id';
import { isMailMessageId } from '@shared/mail/is-mail-message-id';
import { isMailThreadId } from '@shared/mail/is-mail-thread-id';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailThreadId } from '@shared/mail/mail-thread-id';
import { createHash } from 'node:crypto';

import { MailNotFoundError } from '../errors/mail-not-found-error';
import type { ImapMessageAddress } from './imap-message-address';

function encode(path: string): string {
  return Buffer.from(path, 'utf8').toString('base64url');
}

/**
 * A folder's id: its mailbox path, encoded so any name (spaces, other scripts) fits.
 * @param path The mailbox path.
 * @returns Returns the id.
 */
export function imapFolderId(path: string): MailFolderId {
  const id: string = `imap:${encode(path)}`;
  if (!isMailFolderId(id)) {
    throw new MailNotFoundError('That folder name is too long.');
  }
  return id;
}

/**
 * A message's id: its mailbox, the mailbox's UIDVALIDITY and its UID, which together never mean
 * another message.
 */
export function imapMessageId(path: string, uidValidity: string, uid: number): MailMessageId {
  const id: string = `imap:${encode(path)}:${uidValidity}:${String(uid)}`;
  if (!isMailMessageId(id)) {
    throw new MailNotFoundError('That folder name is too long.');
  }
  return id;
}

/**
 * Reads a message id back, refusing anything that isn't one Orbit made.
 * @param id The id.
 * @returns Returns the mailbox, UIDVALIDITY and UID.
 */
export function imapMessageAddress(id: string): ImapMessageAddress {
  const match: RegExpExecArray | null = /^imap:([A-Za-z0-9_-]+):(\d{1,20}):(\d{1,10})$/.exec(id);
  if (match?.[1] === undefined || match[2] === undefined || match[3] === undefined) {
    throw new MailNotFoundError('That is not a message of this account.');
  }
  return { path: Buffer.from(match[1], 'base64url').toString('utf8'), uidValidity: match[2], uid: Number(match[3]) };
}

/**
 * A folder's mailbox path, from its id.
 * @param id The id.
 * @returns Returns the path.
 */
export function imapFolderPath(id: string): string {
  const match: RegExpExecArray | null = /^imap:([A-Za-z0-9_-]+)$/.exec(id);
  if (match?.[1] === undefined) {
    throw new MailNotFoundError('That is not a folder of this account.');
  }
  return Buffer.from(match[1], 'base64url').toString('utf8');
}

/**
 * A conversation's id, from the first message it began with (its `References`, else what it
 * answers, else itself): every message of a thread names the same first one.
 * @param root The first message's `Message-ID`, or a stand-in.
 * @returns Returns the id.
 */
export function imapThreadId(root: string): MailThreadId {
  const id: string = `t:${createHash('sha256').update(root.trim().toLowerCase()).digest('hex').slice(0, 40)}`;
  if (!isMailThreadId(id)) {
    throw new MailNotFoundError('That conversation can’t be named.');
  }
  return id;
}
