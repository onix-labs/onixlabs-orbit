import { pretendAccount } from '@shared/accounts/pretend-account';
import { BulkAction } from '@shared/mail/bulk-action';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';
import { MailOutboxStore } from './mail-outbox-store';
import { SendOutcome } from './send-outcome';
import type { SendReceipt } from './send-receipt';

describe('mail offline', (): void => {
  let rig: MailTestRig;
  let inbox: MailFolderRef;
  let archive: MailFolderRef;
  let sent: MailFolderRef;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const folders: ReadonlyArray<MailFolder> = await rig.service.listFolders();
    const refOf: (role: MailFolderRole) => MailFolderRef = (role: MailFolderRole): MailFolderRef => {
      const folder: MailFolder | undefined = folders.find((candidate: MailFolder): boolean => candidate.role === role);
      if (folder === undefined) {
        throw new Error(`No ${role}.`);
      }
      return { accountId: folder.accountId, folderId: folder.id };
    };
    inbox = refOf(MailFolderRole.Inbox);
    archive = refOf(MailFolderRole.Archive);
    sent = refOf(MailFolderRole.Sent);
  });

  async function idsIn(folder: MailFolderRef): Promise<ReadonlyArray<MailMessageId>> {
    return (await rig.service.listMessages({ folder, limit: 500 })).map(
      (message: MailMessageSummary): MailMessageId => message.id,
    );
  }

  it('keeps a message and three archives made offline through a quit, and makes them when back online', async (): Promise<void> => {
    rig.offline.setOffline(true);
    const three: ReadonlyArray<MailMessageId> = (await idsIn(inbox)).slice(0, 3);

    const { outcome }: SendReceipt = await rig.service.send({
      accountId: pretendAccount.id,
      mode: ComposeMode.New,
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Written on the train',
      body: 'Sent when the train gets in.',
    });
    await rig.service.applyToMany({ accountId: pretendAccount.id, messageIds: three, action: BulkAction.Archive });

    expect(outcome).toBe(SendOutcome.Queued);
    expect(rig.offline.connection.isOffline).toBe(true);
    // Shown at once: the three left the inbox here.
    expect((await idsIn(inbox)).filter((id: MailMessageId): boolean => three.includes(id))).toEqual([]);
    // A quit: what waits is read back from the database by a new store.
    expect(await new MailOutboxStore(rig.offline.database, (): number => 0).count()).toBe(2);
    await rig.service.runOutbox();
    expect(await rig.offline.outbox.count()).toBe(2);

    rig.offline.setOffline(false);
    await rig.service.runOutbox();
    await rig.synchronizer.syncAll();

    expect(await rig.offline.outbox.count()).toBe(0);
    expect(rig.offline.connection.isOffline).toBe(false);
    expect(
      rig.offline.mailbox
        .messages(sent.folderId)
        .some((message: MailMessageSummary): boolean => message.subject === 'Written on the train'),
    ).toBe(true);
    expect(
      rig.offline.mailbox
        .messages(archive.folderId)
        .filter((message: MailMessageSummary): boolean => three.includes(message.id)),
    ).toHaveLength(3);
    expect((await idsIn(archive)).filter((id: MailMessageId): boolean => three.includes(id))).toHaveLength(3);
  });

  it('marks a message read offline, and only once', async (): Promise<void> => {
    const unread: MailMessageSummary | undefined = (await rig.service.listMessages({ folder: inbox, limit: 50 })).find(
      (message: MailMessageSummary): boolean => !message.isRead,
    );
    if (unread === undefined) {
      throw new Error('No unread mail.');
    }
    const before: number = await rig.service.unreadCount();
    rig.offline.setOffline(true);

    await rig.service.markRead({ accountId: pretendAccount.id, messageId: unread.id, isRead: true });
    expect(await rig.service.unreadCount()).toBe(before - 1);

    rig.offline.setOffline(false);
    await rig.service.runOutbox();
    expect(await rig.service.unreadCount()).toBe(before - 1);
    expect(rig.offline.mailbox.message(unread.id)?.isRead).toBe(true);
  });

  it('puts back a change the service refuses for good, and says so', async (): Promise<void> => {
    const [first]: ReadonlyArray<MailMessageId> = await idsIn(inbox);
    if (first === undefined) {
      throw new Error('No mail.');
    }
    rig.offline.setOffline(true);
    await rig.service.applyToMany({ accountId: pretendAccount.id, messageIds: [first], action: BulkAction.Archive });
    expect(await idsIn(inbox)).not.toContain(first);
    // Meanwhile, it was deleted for good elsewhere.
    rig.offline.mailbox.deleteForGood(first);

    rig.offline.setOffline(false);
    await rig.service.runOutbox();

    expect(await rig.offline.outbox.count()).toBe(0);
    expect(rig.offline.refused).toHaveLength(1);
    expect(await idsIn(inbox)).toContain(first);
  });
});
