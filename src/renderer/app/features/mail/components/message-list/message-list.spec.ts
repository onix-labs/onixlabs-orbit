import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { groupConversations } from '@shared/mail/group-conversations';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { PretendMailbox } from '@shared/mail/pretend/pretend-mailbox';
import { beforeEach, describe, expect, it } from 'vitest';

import { hostElement } from '../../../../../../testing/host-element';
import { rowKey } from '../../services/row-key';
import { draggedMailType } from './dragged-mail-type';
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

  it('selects with Command-click and Shift-click rather than opening', (): void => {
    const toggled: Array<MailConversation> = [];
    const extended: Array<MailConversation> = [];
    const opened: Array<MailMessageSummary> = [];
    fixture.componentInstance.toggleRow.subscribe((row: MailConversation): void => {
      toggled.push(row);
    });
    fixture.componentInstance.extendTo.subscribe((row: MailConversation): void => {
      extended.push(row);
    });
    fixture.componentInstance.open.subscribe((message: MailMessageSummary): void => {
      opened.push(message);
    });
    const button: HTMLButtonElement | null = hostElement(fixture).querySelector('[data-testid="message-row"] button');

    button?.dispatchEvent(new MouseEvent('click', { bubbles: true, metaKey: true }));
    button?.dispatchEvent(new MouseEvent('click', { bubbles: true, shiftKey: true }));

    expect(toggled).toHaveLength(1);
    expect(extended).toHaveLength(1);
    expect(opened).toHaveLength(0);
  });

  it('marks selected rows', async (): Promise<void> => {
    const first: HTMLElement | null = hostElement(fixture).querySelector('[data-testid="message-row"]');
    const rows: ReadonlyArray<MailConversation> = fixture.componentInstance.rows();
    const top: MailConversation | undefined = rows[0];
    if (top === undefined) {
      throw new Error('No rows.');
    }
    fixture.componentRef.setInput('checked', new Set<string>([rowKey(top)]));
    await fixture.whenStable();
    expect(first?.hasAttribute('data-checked')).toBe(true);
    expect(first?.querySelector('[aria-label="Selected"]')).not.toBeNull();
  });

  it('drags only the row’s key, under Orbit’s own type', (): void => {
    const set: Array<[string, string]> = [];
    const event: Event = new Event('dragstart', { bubbles: true });
    Object.defineProperty(event, 'dataTransfer', {
      value: {
        effectAllowed: 'none',
        setData: (type: string, data: string): void => {
          set.push([type, data]);
        },
      },
    });
    hostElement(fixture).querySelector('[data-testid="message-row"]')?.dispatchEvent(event);
    const top: MailConversation | undefined = fixture.componentInstance.rows()[0];
    expect(set).toEqual([[draggedMailType, top === undefined ? '' : rowKey(top)]]);
  });
});
