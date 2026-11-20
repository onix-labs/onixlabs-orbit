import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { groupConversations } from '@shared/mail/group-conversations';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { MessageList } from './message-list';

describe('MessageList', (): void => {
  let fixture: ComponentFixture<MessageList>;

  beforeEach(async (): Promise<void> => {
    const mailbox: PretendMailbox = new PretendMailbox(pretendAccount, new Date('2026-11-20T09:00:00Z'));
    fixture = TestBed.createComponent(MessageList);
    fixture.componentRef.setInput('rows', groupConversations(mailbox.allMessages()));
    fixture.componentRef.setInput('now', new Date('2026-11-20T09:00:00Z'));
    await fixture.whenStable();
  });

  it('marks unread, flagged and attached messages', (): void => {
    const element: HTMLElement = hostElement(fixture);
    expect(element.querySelector('[aria-label="Unread"]')).not.toBeNull();
    expect(element.querySelector('[aria-label="Flagged"]')).not.toBeNull();
    expect(element.querySelector('[aria-label="Has attachments"]')).not.toBeNull();
    expect(element.textContent).toContain('Q4 roadmap review');
  });

  it('asks to open the newest message of a conversation', (): void => {
    const opened: Array<MailMessageSummary> = [];
    fixture.componentInstance.open.subscribe((message: MailMessageSummary): void => {
      opened.push(message);
    });
    hostElement(fixture).querySelector<HTMLButtonElement>('[data-testid="message-row"] button')?.click();
    expect(opened).toHaveLength(1);
  });
});
