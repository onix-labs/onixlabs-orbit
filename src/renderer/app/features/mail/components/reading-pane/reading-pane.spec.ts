import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { LabelChange } from '../../services/label-change';
import { ReadingPane } from './reading-pane';

function messageAbout(subject: string): MailMessage {
  const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
  const summary: MailMessageSummary | undefined = mailbox
    .allMessages()
    .find((message: MailMessageSummary): boolean => message.subject.includes(subject));
  const message: MailMessage | undefined = summary === undefined ? undefined : mailbox.message(summary.id);
  if (message === undefined) {
    throw new Error(`No message about ${subject}.`);
  }
  return message;
}

describe('ReadingPane', (): void => {
  let fixture: ComponentFixture<ReadingPane>;

  async function show(message: MailMessage): Promise<void> {
    fixture = TestBed.createComponent(ReadingPane);
    fixture.componentRef.setInput('message', message);
    await fixture.whenStable();
  }

  it('shows HTML in the sandboxed frame, holding back remote pictures', async (): Promise<void> => {
    await show(messageAbout('Calm interfaces'));
    const frame: HTMLIFrameElement | null = hostElement(fixture).querySelector('iframe');
    expect(frame?.srcdoc).toContain('Calm interfaces');
    expect(frame?.srcdoc).not.toContain('https://images.weekindesign.example');
    expect(queryByTestId(fixture, 'images-notice')?.textContent).toContain('3 pictures');
  });

  it('shows the pictures once the user asks', async (): Promise<void> => {
    await show(messageAbout('Calm interfaces'));
    fixture.componentRef.setInput('imagesShown', true);
    await fixture.whenStable();
    expect(hostElement(fixture).querySelector('iframe')?.srcdoc).toContain(
      'https://images.weekindesign.example/header-142.png',
    );
    expect(queryByTestId(fixture, 'images-notice')).toBeUndefined();
  });

  it('never puts the phishing form or script in the frame', async (): Promise<void> => {
    await show(messageAbout('limited'));
    const document: string = hostElement(fixture).querySelector('iframe')?.srcdoc ?? '';
    expect(document).not.toContain('<form');
    expect(document).not.toContain('<script>document');
    expect(document).toContain('title="http://paypa1-security.example/verify/login.php?id=88213"');
  });

  it('shows plain text as text, with links as buttons', async (): Promise<void> => {
    await show(messageAbout('Dinner'));
    const links: Array<string> = [];
    fixture.componentInstance.openLink.subscribe((link: string): void => {
      links.push(link);
    });
    expect(hostElement(fixture).querySelector('iframe')).toBeNull();
    queryByTestId(fixture, 'text-body')?.querySelector('button')?.click();
    expect(links).toEqual(['https://www.example.com/restaurants/cedar-and-salt']);
  });

  it('offers to join the meeting and shows the invitation and attachments', async (): Promise<void> => {
    await show(messageAbout('Design sync'));
    expect(queryByTestId(fixture, 'meeting')?.textContent).toContain('Join Google Meet');
    expect(queryByTestId(fixture, 'invitation')?.textContent).toContain('Invitation attached');
    expect(queryByTestId(fixture, 'attachment')?.textContent).toContain('invite.ics');
  });

  it('shows a Gmail message’s labels, and takes one of the user’s off', async (): Promise<void> => {
    const message: MailMessage = messageAbout('Dinner');
    const work: MailFolder = folderNamed(message, 'Label_1', 'Work', MailFolderRole.Other);
    const inbox: MailFolder = folderNamed(message, 'INBOX', 'Inbox', MailFolderRole.Inbox);
    const all: MailFolder = folderNamed(message, 'orbit-all-mail', 'All Mail', MailFolderRole.All);
    const changes: Array<LabelChange> = [];
    fixture = TestBed.createComponent(ReadingPane);
    fixture.componentRef.setInput('message', { ...message, labelIds: [inbox.id, work.id, all.id] });
    fixture.componentRef.setInput('folders', [inbox, all, work]);
    fixture.componentInstance.labelChange.subscribe((change: LabelChange): void => {
      changes.push(change);
    });
    await fixture.whenStable();

    const chips: ReadonlyArray<string> = Array.from(
      hostElement(fixture).querySelectorAll('[data-testid="label"]'),
      (chip: Element): string => chip.textContent.trim(),
    );
    expect(chips).toEqual(['Inbox', 'Work']);
    hostElement(fixture).querySelector<HTMLButtonElement>('[aria-label="Remove the label Work"]')?.click();
    expect(changes).toEqual([{ folderId: work.id, isApplied: false }]);
    expect(hostElement(fixture).querySelector('[aria-label="Remove the label Inbox"]')).toBeNull();
  });

  it('shows no labels for an account that files each message in one folder', async (): Promise<void> => {
    await show(messageAbout('Dinner'));

    expect(queryByTestId(fixture, 'labels')).toBeUndefined();
  });
});

function folderNamed(message: MailMessage, id: string, name: string, role: MailFolderRole): MailFolder {
  const folderId: MailFolderId = mailFolderIdSchema.parse(id);
  return { accountId: message.accountId, id: folderId, name, role, unreadCount: 0, totalCount: 0 };
}
