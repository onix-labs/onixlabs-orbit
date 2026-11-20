import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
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
});
