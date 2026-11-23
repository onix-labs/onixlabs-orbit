import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { LoadOlderResult } from '@shared/mail/load-older-result';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

describe('MailService older mail', (): void => {
  it('fetches a long inbox a page at a time, down to its oldest message', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create(1000);
    await rig.synchronizer.syncAll();
    const inbox: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Inbox,
    );
    if (inbox === undefined) {
      throw new Error('No inbox.');
    }
    const ref: MailFolderRef = { accountId: inbox.accountId, folderId: inbox.id };
    expect((await rig.service.listMessages({ folder: ref, limit: 5000 })).length).toBeLessThanOrEqual(50);

    let result: LoadOlderResult = { isAtEnd: false };
    let pages: number = 0;
    while (!result.isAtEnd && pages < 100) {
      result = await rig.service.loadOlder({ folder: ref });
      pages++;
    }

    const all: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({ folder: ref, limit: 5000 });
    expect(all.at(-1)?.subject).toBe('Older message 1000');
    expect(new Set<string>(all.map((message: MailMessageSummary): string => message.id)).size).toBe(all.length);
    expect(await rig.service.loadOlder({ folder: ref })).toEqual({ isAtEnd: true });
  });

  it('pages the unified inbox through every account’s inbox', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create(120);
    await rig.synchronizer.syncAll();

    await rig.service.loadOlder({});
    await rig.service.loadOlder({});
    await rig.service.loadOlder({});

    const unified: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({ limit: 5000 });
    const times: ReadonlyArray<string> = unified.map((message: MailMessageSummary): string => message.receivedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(unified.some((message: MailMessageSummary): boolean => message.subject === 'Older message 120')).toBe(true);
  });
});
