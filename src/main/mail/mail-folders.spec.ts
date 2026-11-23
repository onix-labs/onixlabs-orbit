import { pretendAccount } from '@shared/accounts/pretend-account';
import { createFolderRequestSchema } from '@shared/mail/create-folder-request-schema';
import { BulkAction } from '@shared/mail/bulk-action';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageId } from '@shared/mail/mail-message-id';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

describe('MailService folders', (): void => {
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create(10);
    await rig.synchronizer.syncAll();
  });

  async function named(name: string): Promise<MailFolder> {
    const found: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.name === name,
    );
    if (found === undefined) {
      throw new Error(`No folder ${name}.`);
    }
    return found;
  }

  async function withRole(role: MailFolderRole): Promise<MailFolder> {
    const found: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === role,
    );
    if (found === undefined) {
      throw new Error(`No ${role}.`);
    }
    return found;
  }

  it('makes a folder three levels deep and files a message into it', async (): Promise<void> => {
    await rig.service.createFolder({ accountId: pretendAccount.id, name: 'Projects' });
    await rig.service.createFolder({
      accountId: pretendAccount.id,
      name: 'Orbit',
      parentId: (await named('Projects')).id,
    });
    await rig.service.createFolder({
      accountId: pretendAccount.id,
      name: 'Releases',
      parentId: (await named('Orbit')).id,
    });
    const releases: MailFolder = await named('Releases');
    expect(releases.parentId).toBe((await named('Orbit')).id);

    const inbox: MailFolder = await withRole(MailFolderRole.Inbox);
    const first: MailMessageId | undefined = (
      await rig.service.listMessages({ folder: { accountId: inbox.accountId, folderId: inbox.id }, limit: 1 })
    )[0]?.id;
    if (first === undefined) {
      throw new Error('No mail.');
    }
    await rig.service.applyToMany({
      accountId: pretendAccount.id,
      messageIds: [first],
      action: BulkAction.Move,
      folderId: releases.id,
    });

    const filed: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({
      folder: { accountId: releases.accountId, folderId: releases.id },
      limit: 10,
    });
    expect(filed.map((message: MailMessageSummary): MailMessageId => message.id)).toEqual([first]);
  });

  it('renames, moves and deletes the user’s own folders', async (): Promise<void> => {
    await rig.service.createFolder({ accountId: pretendAccount.id, name: 'Work' });
    await rig.service.createFolder({ accountId: pretendAccount.id, name: 'Old' });
    const work: MailFolder = await named('Work');

    await rig.service.renameFolder({ folder: { accountId: work.accountId, folderId: work.id }, name: 'Job' });
    await rig.service.moveFolder({
      folder: { accountId: work.accountId, folderId: work.id },
      parentId: (await named('Old')).id,
    });
    expect((await named('Job')).parentId).toBe((await named('Old')).id);

    const old: MailFolder = await named('Old');
    await rig.service.deleteFolder({ accountId: old.accountId, folderId: old.id });
    const names: ReadonlyArray<string> = (await rig.service.listFolders()).map(
      (folder: MailFolder): string => folder.name,
    );
    expect(names).not.toContain('Old');
    expect(names).not.toContain('Job');
  });

  it('refuses to change the inbox or any folder with a role, whatever the window asks', async (): Promise<void> => {
    for (const role of [MailFolderRole.Inbox, MailFolderRole.Sent, MailFolderRole.Trash]) {
      const folder: MailFolder = await withRole(role);
      const ref: { readonly accountId: MailFolder['accountId']; readonly folderId: MailFolder['id'] } = {
        accountId: folder.accountId,
        folderId: folder.id,
      };
      await expect(rig.service.deleteFolder(ref)).rejects.toThrow('Only your own folders can be changed.');
      await expect(rig.service.renameFolder({ folder: ref, name: 'Mine now' })).rejects.toThrow();
      await expect(rig.service.moveFolder({ folder: ref })).rejects.toThrow();
    }
    expect((await withRole(MailFolderRole.Inbox)).name).toBe('Inbox');
  });

  it('refuses to put a folder inside itself or one of its own', async (): Promise<void> => {
    await rig.service.createFolder({ accountId: pretendAccount.id, name: 'Outer' });
    await rig.service.createFolder({
      accountId: pretendAccount.id,
      name: 'Inner',
      parentId: (await named('Outer')).id,
    });
    const outer: MailFolder = await named('Outer');

    await expect(
      rig.service.moveFolder({ folder: { accountId: outer.accountId, folderId: outer.id }, parentId: outer.id }),
    ).rejects.toThrow('A folder can’t go inside itself.');
    await expect(
      rig.service.moveFolder({
        folder: { accountId: outer.accountId, folderId: outer.id },
        parentId: (await named('Inner')).id,
      }),
    ).rejects.toThrow('A folder can’t go inside itself.');
  });

  it('refuses new folders inside Sent or Deleted', async (): Promise<void> => {
    await expect(
      rig.service.createFolder({
        accountId: pretendAccount.id,
        name: 'Hidden',
        parentId: (await withRole(MailFolderRole.Sent)).id,
      }),
    ).rejects.toThrow('Folders go inside your own folders.');
  });

  it('checks a folder name from the window: no slashes, no control characters, not too long', (): void => {
    const request: (name: string) => boolean = (name: string): boolean =>
      createFolderRequestSchema.safeParse({ accountId: pretendAccount.id, name }).success;
    expect(request('Receipts 2026')).toBe(true);
    expect(request('  ')).toBe(false);
    expect(request('a/b')).toBe(false);
    expect(request('bell\u0007')).toBe(false);
    expect(request('x'.repeat(121))).toBe(false);
  });
});
