import { TestBed } from '@angular/core/testing';
import { ComposeMode } from '@shared/mail/compose-mode';
import { BulkAction } from '@shared/mail/bulk-action';
import { FolderAction } from '@shared/mail/folder-action';
import type { MailConversation } from '@shared/mail/mail-conversation';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { MailSendFailure } from '@shared/mail/mail-send-failure';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { Intent } from '@pebble/core/intent';
import { PebbleToasts } from '@pebble/services/pebble-toasts';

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

  it('names the message being opened as the one shown, never the one before it', async (): Promise<void> => {
    await store.open(row('Dinner').latest);
    const next: MailMessageSummary = row('Q4 roadmap').latest;

    const opening: Promise<void> = store.open(next);

    // Still loading: the previous message is in the reading pane's data, but not "shown".
    expect(store.message()?.subject).toBe('Dinner on Saturday?');
    expect(store.shownMessage()?.id).toBe(next.id);
    await opening;
    expect(store.shownMessage()?.id).toBe(next.id);
    expect(store.shownMessage()).toBe(store.message());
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

  it('stays on the message clicked while the one before it was still being archived', async (): Promise<void> => {
    await store.open(row('Dinner').latest);
    const clicked: MailMessageSummary = row('Q4 roadmap').latest;

    const archiving: Promise<void> = store.archive();
    const opening: Promise<void> = store.open(clicked);
    await Promise.all([archiving, opening]);

    expect(store.message()?.id).toBe(clicked.id);
  });

  it('never lets a message that arrives late replace the one clicked after it', async (): Promise<void> => {
    const slow: MailMessageSummary = row('Dinner').latest;
    const clicked: MailMessageSummary = row('Q4 roadmap').latest;
    const late: MailMessage = await bridge.mail.getMessage({ accountId: slow.accountId, messageId: slow.id });
    let arrive: (message: MailMessage) => void = (): void => undefined;
    vi.spyOn(bridge.mail, 'getMessage').mockReturnValueOnce(
      new Promise<MailMessage>((resolve: (message: MailMessage) => void): void => {
        arrive = resolve;
      }),
    );

    const first: Promise<void> = store.open(slow);
    await store.open(clicked);
    arrive(late);
    await first;

    expect(store.message()?.id).toBe(clicked.id);
  });

  it('reports the message asked about, not the one open by then', async (): Promise<void> => {
    await store.open(row('Dinner').latest);
    const asked: MailMessage | undefined = store.message();
    if (asked === undefined) {
      throw new Error('Nothing is open.');
    }
    const open: MailMessageSummary = row('Q4 roadmap').latest;
    await store.open(open);

    await store.reportPhishing(asked);

    const subjects: ReadonlyArray<string> = store
      .rows()
      .map((conversation: MailConversation): string => conversation.latest.subject);
    expect(subjects).not.toContain('Dinner on Saturday?');
    expect(store.message()?.id).toBe(open.id);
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
    vi.spyOn(bridge.mail, 'applyToMany').mockRejectedValue(new Error('offline'));

    await store.archive();

    expect(store.rows()).toHaveLength(before);
    expect(store.message()?.subject).toBe('Dinner on Saturday?');
  });

  it('keeps a message in the list when deleting it fails', async (): Promise<void> => {
    const before: number = store.rows().length;
    await store.open(row('Dinner').latest);
    vi.spyOn(bridge.mail, 'applyToMany').mockRejectedValue(new Error('offline'));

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

  function folderWith(role: MailFolderRole): MailFolder {
    const found: MailFolder | undefined = store.folders().find((folder: MailFolder): boolean => folder.role === role);
    if (found === undefined) {
      throw new Error(`No ${role} folder.`);
    }
    return found;
  }

  function subjects(): ReadonlyArray<string> {
    return store.rows().map((conversation: MailConversation): string => conversation.latest.subject);
  }

  it('selects with Command-click, Shift-click and Command-A, and clears', (): void => {
    const rows: ReadonlyArray<MailConversation> = store.rows();
    const [first, , third]: ReadonlyArray<MailConversation | undefined> = rows;
    if (first === undefined || third === undefined) {
      throw new Error('Too few rows.');
    }
    store.toggleSelected(first);
    expect(store.selectedRows().size).toBe(1);
    store.selectThrough(third);
    expect(store.selectedRows().size).toBe(3);
    store.toggleSelected(first);
    expect(store.selectedRows().size).toBe(2);
    store.selectAll();
    expect(store.selectedRows().size).toBe(rows.length);
    store.clearSelection();
    expect(store.selectionCount()).toBe(0);
  });

  it('archives the selection in one request, and puts it back with Undo', async (): Promise<void> => {
    await store.selectFolder(folderWith(MailFolderRole.Inbox));
    const before: ReadonlyArray<string> = subjects();
    store.selectAll();
    const spy: ReturnType<typeof vi.spyOn> = vi.spyOn(bridge.mail, 'applyToMany');

    await store.applyTo(BulkAction.Archive);

    expect(spy).toHaveBeenCalledTimes(1);
    expect(store.rows()).toHaveLength(0);
    expect(store.selectionCount()).toBe(0);

    await store.undoLast();

    expect([...subjects()].sort()).toEqual([...before].sort());
  });

  it('moves the open message to Junk, and back', async (): Promise<void> => {
    await store.open(row('Dinner').latest);
    await store.junk();
    expect(subjects().some((subject: string): boolean => subject.includes('Dinner'))).toBe(false);

    await store.selectFolder(folderWith(MailFolderRole.Junk));
    expect(subjects().some((subject: string): boolean => subject.includes('Dinner'))).toBe(true);
    store.toggleSelected(row('Dinner'));
    await store.notJunk();
    expect(subjects().some((subject: string): boolean => subject.includes('Dinner'))).toBe(false);
  });

  it('moves the selection to a folder of its account', async (): Promise<void> => {
    store.toggleSelected(row('Dinner'));
    await store.moveTo(folderWith(MailFolderRole.Archive));
    await store.selectFolder(folderWith(MailFolderRole.Archive));
    expect(subjects().some((subject: string): boolean => subject.includes('Dinner'))).toBe(true);
  });

  it('narrows and orders the list', (): void => {
    store.setConversationView(false);
    const newestFirst: ReadonlyArray<string> = subjects();
    store.setView({ isUnreadOnly: true, isFlaggedOnly: false, isWithAttachmentsOnly: false, isOldestFirst: false });
    expect(store.rows().every((conversation: MailConversation): boolean => conversation.unreadCount > 0)).toBe(true);
    store.setView({ isUnreadOnly: false, isFlaggedOnly: true, isWithAttachmentsOnly: false, isOldestFirst: false });
    expect(store.rows().every((conversation: MailConversation): boolean => conversation.isFlagged)).toBe(true);
    store.setView({ isUnreadOnly: false, isFlaggedOnly: false, isWithAttachmentsOnly: true, isOldestFirst: false });
    expect(store.rows().every((conversation: MailConversation): boolean => conversation.hasAttachments)).toBe(true);
    store.setView({ isUnreadOnly: false, isFlaggedOnly: false, isWithAttachmentsOnly: false, isOldestFirst: true });
    expect(subjects()).toEqual([...newestFirst].reverse());
  });

  it('marks a whole folder read, and empties Deleted Items', async (): Promise<void> => {
    await store.selectFolder(folderWith(MailFolderRole.Inbox));
    await store.applyToFolder(FolderAction.MarkAllRead);
    expect(store.rows().every((conversation: MailConversation): boolean => conversation.unreadCount === 0)).toBe(true);

    await store.open(row('Dinner').latest);
    await store.remove();
    await store.selectFolder(folderWith(MailFolderRole.Trash));
    expect(store.rows().length).toBeGreaterThan(0);
    await store.applyToFolder(FolderAction.Empty);
    expect(store.rows()).toHaveLength(0);
  });

  it('makes a folder three levels deep and files a message into it', async (): Promise<void> => {
    const named: (name: string) => MailFolder = (name: string): MailFolder => {
      const found: MailFolder | undefined = store.folders().find((folder: MailFolder): boolean => folder.name === name);
      if (found === undefined) {
        throw new Error(`No folder ${name}.`);
      }
      return found;
    };
    await store.createFolder(pretendAccount.id, 'Projects');
    await store.createFolder(pretendAccount.id, 'Orbit', named('Projects').id);
    await store.createFolder(pretendAccount.id, 'Releases', named('Orbit').id);
    expect(named('Releases').parentId).toBe(named('Orbit').id);

    store.toggleSelected(row('Dinner'));
    await store.moveTo(named('Releases'));
    await store.selectFolder(named('Releases'));
    expect(subjects()).toEqual(['Dinner on Saturday?']);

    await store.renameFolder(named('Releases'), 'Shipped');
    await store.moveFolder(named('Shipped'), undefined);
    expect(named('Shipped').parentId).toBeUndefined();
    await store.deleteFolder(named('Shipped'));
    expect(store.folders().some((folder: MailFolder): boolean => folder.name === 'Shipped')).toBe(false);
    expect(store.heading()).toBe('All inboxes');
  });

  it('opens a message by id, as a clicked notification asks, and ignores ids that aren’t ids', async (): Promise<void> => {
    const dinner: MailMessageSummary = row('Dinner').latest;
    await store.openById('../../etc', dinner.id);
    expect(store.message()).toBeUndefined();

    await store.openById(dinner.accountId, dinner.id);
    expect(store.message()?.subject).toBe('Dinner on Saturday?');
  });

  it('tells the user when a change made offline was put back', (): void => {
    const show: ReturnType<typeof vi.spyOn> = vi.spyOn(TestBed.inject(PebbleToasts), 'show');

    bridge.mail.refuse('A change made offline couldn’t be made, so it was put back.');

    expect(show).toHaveBeenCalledWith('A change made offline couldn’t be made, so it was put back.', Intent.Warning);
  });

  it('opens the next unread message', async (): Promise<void> => {
    await store.openNextUnread();
    expect(store.message()).toBeDefined();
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
