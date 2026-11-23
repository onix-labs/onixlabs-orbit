import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderId } from '@shared/mail/mail-folder-id';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import type { LabelChange } from '../../services/label-change';
import { OrbitBridge } from '../../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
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

  beforeEach((): void => {
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: new PreviewOrbitBridge() }] });
  });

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

  it('shows the whole conversation oldest first, folded to a line each, and folds a quote', async (): Promise<void> => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date());
    const thread: ReadonlyArray<MailMessageSummary> = mailbox
      .allMessages()
      .filter((message: MailMessageSummary): boolean => message.subject.includes('Q4 roadmap'))
      .reverse();
    const latest: MailMessageSummary | undefined = thread.at(-1);
    const message: MailMessage | undefined = latest === undefined ? undefined : mailbox.message(latest.id);
    if (message === undefined) {
      throw new Error('No roadmap thread.');
    }
    fixture = TestBed.createComponent(ReadingPane);
    fixture.componentRef.setInput('message', message);
    fixture.componentRef.setInput('thread', thread);
    await fixture.whenStable();

    const lines: ReadonlyArray<string> = Array.from(
      hostElement(fixture).querySelectorAll('[data-testid="conversation-message"]'),
      (line: Element): string => line.textContent,
    );
    expect(lines).toHaveLength(5);
    expect(lines[0]).toContain('Priya Natarajan');
    expect(queryByTestId(fixture, 'text-body')?.textContent).not.toContain('Confirmed');
    expect(queryByTestId(fixture, 'show-quoted')).not.toBeUndefined();
  });

  it('prints the message with its header escaped, so a subject can never add markup', async (): Promise<void> => {
    const message: MailMessage = { ...messageAbout('Dinner'), subject: '<script>alert(1)</script>' };
    await show(message);
    const printed: Array<string> = [];
    fixture.componentInstance.printMessage.subscribe((html: string): void => {
      printed.push(html);
    });

    queryByTestId(fixture, 'print')?.click();

    expect(printed[0]).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(printed[0]).not.toContain('<script>alert(1)');
    expect(printed[0]).toContain("default-src 'none'");
  });

  it('offers to unsubscribe only from a message that says how', async (): Promise<void> => {
    await show(messageAbout('Calm interfaces'));
    expect(queryByTestId(fixture, 'unsubscribe')).not.toBeUndefined();
    await show(messageAbout('Dinner'));
    expect(queryByTestId(fixture, 'unsubscribe')).toBeUndefined();
  });
});

function folderNamed(message: MailMessage, id: string, name: string, role: MailFolderRole): MailFolder {
  const folderId: MailFolderId = mailFolderIdSchema.parse(id);
  return { accountId: message.accountId, id: folderId, name, role, unreadCount: 0, totalCount: 0 };
}
