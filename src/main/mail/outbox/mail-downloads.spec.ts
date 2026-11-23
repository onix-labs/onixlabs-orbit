import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { pretendAccount } from '@shared/accounts/pretend-account';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';

describe('downloaded mail', (): void => {
  async function inboxOf(rig: MailTestRig): Promise<MailFolder> {
    const inbox: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox,
    );
    if (inbox === undefined) {
      throw new Error('No inbox.');
    }
    return inbox;
  }

  it('fetches the text of the last two weeks’ inbox ahead, to read offline', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const inbox: MailFolder = await inboxOf(rig);
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    const since: string = new Date(Date.parse('2026-11-06T09:00:00.000Z')).toISOString();
    expect((await rig.cache.withoutDetail(ref, since, 100)).length).toBeGreaterThan(0);

    await rig.service.fetchAhead(pretendAccount, inbox);

    expect(await rig.cache.withoutDetail(ref, since, 100)).toEqual([]);
    rig.offline.setOffline(true);
    const any: MailMessageSummary | undefined = (await rig.service.listMessages({ folder: ref, limit: 1 }))[0];
    if (any === undefined) {
      throw new Error('No mail.');
    }
    await expect(rig.service.getMessage({ accountId: any.accountId, messageId: any.id })).resolves.toMatchObject({
      id: any.id,
    });
  });

  it('keeps downloaded mail under its limit as it fills, letting go of the longest unread first', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create(300);
    await rig.synchronizer.syncAll();
    const summaries: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({ limit: 300 });
    const big: string = 'x'.repeat(20_000);
    let at: number = 0;
    for (const summary of summaries) {
      await rig.cache.saveDetail(
        summary.accountId,
        summary.id,
        { cc: [], replyTo: [], body: { kind: MailBodyKind.Text, content: big }, attachments: [], meetingLinks: [] },
        big,
        at++,
      );
    }
    expect(await rig.cache.downloadedBytes()).toBeGreaterThan(1024 * 1024);

    await rig.cache.trimDownloads(1024 * 1024);

    expect(await rig.cache.downloadedBytes()).toBeLessThanOrEqual(1024 * 1024);
    // The newest downloads stay.
    const newest: MailMessageSummary | undefined = summaries.at(-1);
    expect(newest === undefined ? undefined : await rig.cache.getDetail(newest.accountId, newest.id)).toBeDefined();

    await rig.service.clearDownloads();
    expect(await rig.cache.downloadedBytes()).toBe(0);
  });
});
