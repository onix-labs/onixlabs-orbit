import { TestBed } from '@angular/core/testing';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { MailStore } from './mail-store';

describe('MailStore', (): void => {
  let bridge: PreviewOrbitBridge;
  let store: MailStore;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({ providers: [{ provide: OrbitBridge, useValue: bridge }, MailStore] });
    store = TestBed.inject(MailStore);
    await store.start();
  });

  function row(subject: string): MailConversation {
    const found: MailConversation | undefined = store
      .rows()
      .find((conversation: MailConversation): boolean => conversation.latest.subject.includes(subject));
    if (found === undefined) {
      throw new Error(`No row about ${subject}.`);
    }
    return found;
  }

  it('shows every inbox, grouped into conversations', (): void => {
    expect(store.heading()).toBe('All inboxes');
    expect(store.rows().length).toBeGreaterThan(5);
    expect(row('Q4 roadmap').messages.length).toBeGreaterThan(1);
    store.setConversationView(false);
    expect(store.rows().every((conversation: MailConversation): boolean => conversation.messages.length === 1)).toBe(
      true,
    );
  });

  it('opens a message and marks it read', async (): Promise<void> => {
    const before: number = await bridge.mail.getUnreadCount();
    await store.open(row('Dinner').latest);
    expect(store.message()?.subject).toBe('Dinner on Saturday?');
    expect(store.message()?.isRead).toBe(true);
    expect(await bridge.mail.getUnreadCount()).toBe(before - 1);
  });

  it('moves through the list with next and previous', async (): Promise<void> => {
    await store.openNext();
    const first: string | undefined = store.message()?.id;
    await store.openNext();
    expect(store.message()?.id).not.toBe(first);
    await store.openPrevious();
    expect(store.message()?.id).toBe(first);
  });

  it('archives the open message and opens the next one', async (): Promise<void> => {
    await store.open(row('Dinner').latest);
    await store.archive();
    expect(
      store.rows().some((conversation: MailConversation): boolean => conversation.latest.subject.includes('Dinner')),
    ).toBe(false);
    expect(store.message()).toBeDefined();
  });

  it('searches, and goes back to a folder', async (): Promise<void> => {
    await store.search('invoice');
    expect(store.heading()).toBe('Results for “invoice”');
    expect(store.rows()).toHaveLength(1);
    const sent: MailFolder | undefined = store
      .folders()
      .find((folder: MailFolder): boolean => folder.role === MailFolderRole.Sent);
    if (sent === undefined) {
      throw new Error('No Sent folder.');
    }
    await store.selectFolder(sent);
    expect(store.heading()).toBe('Sent');
  });

  it('keeps a message in the list when archiving it fails', async (): Promise<void> => {
    const before: number = store.rows().length;
    await store.open(row('Dinner').latest);
    vi.spyOn(bridge.mail, 'archive').mockRejectedValue(new Error('offline'));

    await store.archive();

    expect(store.rows()).toHaveLength(before);
    expect(store.message()?.subject).toBe('Dinner on Saturday?');
  });

  it('keeps a message in the list when deleting it fails', async (): Promise<void> => {
    const before: number = store.rows().length;
    await store.open(row('Dinner').latest);
    vi.spyOn(bridge.mail, 'delete').mockRejectedValue(new Error('offline'));

    await store.remove();

    expect(store.rows()).toHaveLength(before);
  });

  it('searches by filters alone, and adds what the accounts find without listing anything twice', async (): Promise<void> => {
    await store.search('', { filters: { isFlagged: true } });

    const ids: ReadonlyArray<string> = store
      .rows()
      .flatMap((row: MailConversation): ReadonlyArray<string> =>
        row.messages.map((message: MailMessageSummary): string => message.id),
      );
    expect(store.heading()).toBe('Results');
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set<string>(ids).size).toBe(ids.length);
    expect(store.isSearchingServer()).toBe(false);
  });

  it('sends what the user wrote', async (): Promise<void> => {
    await expect(store.send(outgoing('ada@example.com'))).resolves.toEqual({ isSent: true });
    expect(bridge.mail.sent).toHaveLength(1);
  });

  it('answers why a send failed, and sends nothing', async (): Promise<void> => {
    await expect(store.send(outgoing('nobody@bounce.invalid'))).resolves.toEqual({
      isSent: false,
      failure: MailSendFailure.Refused,
    });
    expect(bridge.mail.sent).toHaveLength(0);
  });
});

function outgoing(address: string): OutgoingMail {
  return {
    accountId: pretendAccount.id,
    mode: ComposeMode.New,
    to: [{ name: '', address }],
    cc: [],
    bcc: [],
    subject: 'Hello',
    body: 'Hi',
  };
}
