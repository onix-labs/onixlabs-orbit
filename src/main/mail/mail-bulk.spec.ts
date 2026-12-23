import { BulkAction } from '@shared/mail/bulk-action';
import type { BulkMailResult } from '@shared/mail/bulk-mail-result';
import { FolderAction } from '@shared/mail/folder-action';
import type { FolderActionResult } from '@shared/mail/folder-action-result';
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

  it('moves a message reported as phishing to Junk', async (): Promise<void> => {
    const [one]: ReadonlyArray<MailMessageId> = await idsIn(inbox);
    if (one === undefined) {
      throw new Error('No mail.');
    }

    const result: BulkMailResult = await rig.service.applyToMany({
      accountId: pretendAccount.id,
      messageIds: [one],
      action: BulkAction.ReportPhishing,
    });

    expect(result.failed).toBe(0);
    expect(await idsIn(inbox)).not.toContain(one);
  });

  it('marks a whole folder read', async (): Promise<void> => {
    const result: FolderActionResult = await rig.service.applyToFolder({
      folder: inbox,
      action: FolderAction.MarkAllRead,
    });

    expect(result.done).toBeGreaterThan(0);
    expect(result.failed).toBe(0);
    expect(await rig.service.unreadCount()).toBe(0);
  });

  it('empties Deleted Items for good', async (): Promise<void> => {
    const three: ReadonlyArray<MailMessageId> = (await idsIn(inbox)).slice(0, 3);
    await rig.service.applyToMany({ accountId: pretendAccount.id, messageIds: three, action: BulkAction.Delete });
    const trash: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Trash,
    );
    if (trash === undefined) {
      throw new Error('No trash.');
    }
    const ref: MailFolderRef = { accountId: trash.accountId, folderId: trash.id };

    const result: FolderActionResult = await rig.service.applyToFolder({ folder: ref, action: FolderAction.Empty });

    expect(result.done).toBeGreaterThanOrEqual(3);
    expect(await idsIn(ref)).toEqual([]);
  });

  it('refuses to empty any folder but Deleted Items and Junk, whatever the window asks', async (): Promise<void> => {
    const before: number = (await idsIn(inbox)).length;

    await expect(rig.service.applyToFolder({ folder: inbox, action: FolderAction.Empty })).rejects.toThrow(
      'Only Deleted Items and Junk can be emptied.',
    );
    await expect(rig.service.applyToFolder({ folder: archive, action: FolderAction.Empty })).rejects.toThrow();
    expect(await idsIn(inbox)).toHaveLength(before);
  });
});
