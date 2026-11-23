import { BulkAction } from '@shared/mail/bulk-action';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { MovedMessage } from '@shared/mail/moved-message';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

describe('MailService acting on many messages', (): void => {
  let rig: MailTestRig;
  let inbox: MailFolderRef;
  let archive: MailFolderRef;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create(60);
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
  });

  async function idsIn(folder: MailFolderRef): Promise<ReadonlyArray<MailMessageId>> {
    return (await rig.service.listMessages({ folder, limit: 500 })).map(
      (message: MailMessageSummary): MailMessageId => message.id,
    );
  }

  it('archives fifty messages in one go, and undoes it', async (): Promise<void> => {
    const fifty: ReadonlyArray<MailMessageId> = (await idsIn(inbox)).slice(0, 50);
    expect(fifty).toHaveLength(50);

    const result: BulkMailResult = await rig.service.applyToMany({
      accountId: pretendAccount.id,
      messageIds: fifty,
      action: BulkAction.Archive,
    });

    expect(result.failed).toBe(0);
    expect(result.moved).toHaveLength(50);
    expect((await idsIn(inbox)).filter((id: MailMessageId): boolean => fifty.includes(id))).toEqual([]);
    expect((await idsIn(archive)).filter((id: MailMessageId): boolean => fifty.includes(id))).toHaveLength(50);

    await rig.service.applyToMany({
      accountId: pretendAccount.id,
      messageIds: result.moved.map((moved: MovedMessage): MailMessageId => moved.id),
      action: BulkAction.Move,
      folderId: inbox.folderId,
    });
    expect((await idsIn(inbox)).filter((id: MailMessageId): boolean => fifty.includes(id))).toHaveLength(50);
  });

  it('marks many read in one go, keeping the counts right', async (): Promise<void> => {
    const unread: ReadonlyArray<MailMessageSummary> = (
      await rig.service.listMessages({ folder: inbox, limit: 500 })
    ).filter((message: MailMessageSummary): boolean => !message.isRead);
    const before: number = await rig.service.unreadCount();

    const result: BulkMailResult = await rig.service.applyToMany({
      accountId: pretendAccount.id,
      messageIds: unread.map((message: MailMessageSummary): MailMessageId => message.id),
      action: BulkAction.MarkRead,
    });

    expect(unread.length).toBeGreaterThan(0);
    expect(result.failed).toBe(0);
    expect(await rig.service.unreadCount()).toBe(before - unread.length);
  });

  it('moves to Junk and back', async (): Promise<void> => {
    const two: ReadonlyArray<MailMessageId> = (await idsIn(inbox)).slice(0, 2);

    await rig.service.applyToMany({ accountId: pretendAccount.id, messageIds: two, action: BulkAction.Junk });
    const junk: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Junk,
    );
    if (junk === undefined) {
      throw new Error('No junk.');
    }
    expect(await idsIn({ accountId: junk.accountId, folderId: junk.id })).toEqual(expect.arrayContaining([...two]));
    await rig.service.applyToMany({ accountId: pretendAccount.id, messageIds: two, action: BulkAction.NotJunk });

    expect(await idsIn(inbox)).toEqual(expect.arrayContaining([...two]));
  });
});
