import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

describe('MailService.conversation', (): void => {
  it('shows a five-message conversation whole, the two sent replies among them, oldest first', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const folders: ReadonlyArray<MailFolder> = await rig.service.listFolders();
    const sent: MailFolder | undefined = folders.find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Sent,
    );
    const opened: MailMessageSummary | undefined = (await rig.service.search({ query: 'roadmap', limit: 20 })).find(
      (message: MailMessageSummary): boolean => message.from.name === 'Tom Okafor',
    );
    if (opened === undefined || sent === undefined) {
      throw new Error('No roadmap reply.');
    }

    const thread: ReadonlyArray<MailMessageSummary> = await rig.service.conversation({
      accountId: pretendAccount.id,
      messageId: opened.id,
    });

    expect(thread).toHaveLength(5);
    expect(thread.filter((message: MailMessageSummary): boolean => message.folderId === sent.id)).toHaveLength(2);
    const times: ReadonlyArray<string> = thread.map((message: MailMessageSummary): string => message.receivedAt);
    expect([...times].sort()).toEqual(times);
  });

  it('leaves out what was deleted', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const thread: ReadonlyArray<MailMessageSummary> = (
      await rig.service.search({ query: 'roadmap', limit: 20 })
    ).filter((message: MailMessageSummary): boolean => message.from.name === 'Tom Okafor');
    const tom: MailMessageSummary | undefined = thread[0];
    if (tom === undefined) {
      throw new Error('No roadmap reply.');
    }
    const first: MailMessageSummary | undefined = (
      await rig.service.conversation({ accountId: pretendAccount.id, messageId: tom.id })
    )[0];
    if (first === undefined) {
      throw new Error('No conversation.');
    }

    await rig.service.delete({ accountId: pretendAccount.id, messageId: first.id });

    expect(await rig.service.conversation({ accountId: pretendAccount.id, messageId: tom.id })).toHaveLength(4);
  });
});
