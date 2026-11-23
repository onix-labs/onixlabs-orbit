import { describe, expect, it } from 'vitest';

import { pretendAccount } from '../../accounts/pretend-account';
import { ComposeMode } from '../compose-mode';
import type { MailFolder } from '../mail-folder';
import type { MailFolderId } from '../mail-folder-id';
import { MailFolderRole } from '../mail-folder-role';
import type { MailMessage } from '../mail-message';
import type { MailMessageId } from '../mail-message-id';
import type { MailMessageSummary } from '../mail-message-summary';
import { PretendMailbox } from './pretend-mailbox';
import { PretendSendRefusedError } from './pretend-send-refused-error';

const now: Date = new Date('2026-11-20T09:00:00.000Z');

function inboxOf(mailbox: PretendMailbox): MailFolderId {
  const inbox: MailFolderId | undefined = mailbox.folderFor(MailFolderRole.Inbox);
  if (inbox === undefined) {
    throw new Error('No inbox.');
  }
  return inbox;
}

describe('PretendMailbox', (): void => {
  it('has the usual folders with unread counts', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const roles: Array<MailFolderRole> = mailbox.folders().map((folder: MailFolder): MailFolderRole => folder.role);
    expect(roles).toEqual(expect.arrayContaining([MailFolderRole.Inbox, MailFolderRole.Sent, MailFolderRole.Trash]));
    const inbox: MailFolder | undefined = mailbox
      .folders()
      .find((folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox);
    expect(inbox?.unreadCount).toBeGreaterThan(0);
  });

  it('finds the invitation UID and meeting link in the invitation', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const invite: MailMessageSummary | undefined = mailbox.search('Design sync invitation', 5)[0];
    const message: MailMessage | undefined = invite === undefined ? undefined : mailbox.message(invite.id);
    expect(message?.invitationUid).toBe('7kq2m9design-sync-2026-11-26@google.com');
    expect(message?.meetingLinks).toEqual(['https://meet.google.com/xvd-qpmz-kte']);
  });

  it('moves a deleted message to Deleted, then deletes it for good', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const first: MailMessageId | undefined = mailbox.messages(inboxOf(mailbox))[0]?.id;
    if (first === undefined) {
      throw new Error('Empty inbox.');
    }
    mailbox.delete(first);
    expect(mailbox.message(first)?.folderId).toBe(mailbox.folderFor(MailFolderRole.Trash));
    mailbox.delete(first);
    expect(mailbox.message(first)).toBeUndefined();
  });

  it('keeps sent mail in Sent, in the conversation it answers', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const original: MailMessageSummary | undefined = mailbox.messages(inboxOf(mailbox))[0];
    if (original === undefined) {
      throw new Error('Empty inbox.');
    }
    const sent: MailMessageId = mailbox.send(
      {
        accountId: pretendAccount.id,
        mode: ComposeMode.Reply,
        original: original.id,
        to: [original.from],
        cc: [],
        bcc: [],
        subject: 'Re: hello',
        body: 'Thanks <b>!</b>',
      },
      now,
    );
    const message: MailMessage | undefined = mailbox.message(sent);
    expect(message?.folderId).toBe(mailbox.folderFor(MailFolderRole.Sent));
    expect(message?.threadId).toBe(original.threadId);
    expect(message?.body.content.trim()).toBe('<p>Thanks &lt;b&gt;!&lt;/b&gt;</p>');
  });

  it('refuses to send to a .invalid address, keeping nothing in Sent', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const sent: MailFolderId | undefined = mailbox.folderFor(MailFolderRole.Sent);
    const before: number = sent === undefined ? 0 : mailbox.messages(sent).length;

    expect((): MailMessageId =>
      mailbox.send(
        {
          accountId: pretendAccount.id,
          mode: ComposeMode.New,
          to: [{ name: 'Ada', address: 'ada@example.com' }],
          cc: [],
          bcc: [{ name: '', address: 'nobody@bounce.invalid' }],
          subject: 'Hello',
          body: 'Hi',
        },
        now,
      ),
    ).toThrow(PretendSendRefusedError);
    expect(sent === undefined ? 0 : mailbox.messages(sent).length).toBe(before);
  });

  it('delivers waiting messages one at a time', (): void => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, now);
    const before: number = mailbox.allMessages().length;
    expect(mailbox.deliverNext(now)?.isRead).toBe(false);
    expect(mailbox.allMessages()).toHaveLength(before + 1);
  });
});
