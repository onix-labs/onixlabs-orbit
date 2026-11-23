import { pretendAccount } from '@shared/accounts/pretend-account';
import { mailNotificationDefaults } from '@shared/mail/mail-notification-defaults';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { mailThreadIdSchema } from '@shared/mail/mail-thread-id-schema';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';
import { buildMailNotice } from './build-mail-notice';
import type { MailNotice } from './mail-notice';
import { plainNoticeText } from './plain-notice-text';

describe('new-mail notifications', (): void => {
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
  });

  it('says nothing for the first fetch of an account, then one notification per arrival', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    expect(rig.notifier.shown).toHaveLength(0);

    await rig.synchronizer.syncAll();

    expect(rig.notifier.shown).toHaveLength(1);
    expect(rig.notifier.shown[0]?.title).toBe('Priya Natarajan');
    expect(rig.notifier.shown[0]?.body).toContain('Quick question about the budget');
  });

  it('opens the message when the notification is clicked', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    await rig.synchronizer.syncAll();

    rig.notifier.click();
    await Promise.resolve();

    expect(rig.opener.opened).toEqual([rig.notifier.shown[0]?.opens]);
    expect(rig.opener.opened[0]?.accountId).toBe(pretendAccount.id);
  });

  it('stays quiet when turned off, or for a muted account', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    rig.setNotificationSettings({ ...mailNotificationDefaults, isEnabled: false });
    await rig.synchronizer.syncAll();
    rig.setNotificationSettings({ ...mailNotificationDefaults, mutedAccountIds: [pretendAccount.id] });
    await rig.synchronizer.syncAll();

    expect(rig.notifier.shown).toHaveLength(0);
  });

  it('hides the subject and preview when asked', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    rig.setNotificationSettings({ ...mailNotificationDefaults, isPreviewShown: false });
    await rig.synchronizer.syncAll();

    expect(rig.notifier.shown[0]?.body).toBe('New message');
  });
});

describe('buildMailNotice', (): void => {
  function message(index: number, name: string): MailMessageSummary {
    return {
      accountId: pretendAccount.id,
      id: mailMessageIdSchema.parse(`m${String(index)}`),
      folderId: mailFolderIdSchema.parse('inbox'),
      threadId: mailThreadIdSchema.parse(`t${String(index)}`),
      from: { name, address: `${name.toLowerCase()}@example.com` },
      to: [],
      subject: `Subject ${String(index)}`,
      preview: 'A line',
      receivedAt: '2026-11-20T08:00:00.000Z',
      isRead: false,
      isFlagged: false,
      hasAttachments: false,
    };
  }

  it('makes several arrivals at once one notification that counts them', (): void => {
    const notice: MailNotice = buildMailNotice(
      pretendAccount,
      [message(1, 'Sam'), message(2, 'Ada'), message(3, 'Tom'), message(4, 'Sam'), message(5, 'Lee')],
      true,
    );
    expect(notice).toMatchObject({ title: '5 new messages', body: 'From Sam, Ada and 2 more', opens: undefined });
  });

  it('shows only plain text, whatever the message carries', (): void => {
    const sneaky: MailMessageSummary = {
      ...message(1, 'Bank\u202Eknab'),
      subject: '<b>Urgent</b>\u0007\nclick\u200Bhere',
      preview: 'x'.repeat(500),
    };

    const notice: MailNotice = buildMailNotice(pretendAccount, [sneaky], true);

    expect(notice.title).toBe('Bank knab');
    expect(notice.body.split('\n')[0]).toBe('<b>Urgent</b> click here');
    expect((notice.body.split('\n')[1] ?? '').length).toBeLessThanOrEqual(160);
    expect(plainNoticeText('a\u0000b\u2066c', 10)).toBe('a b c');
  });
});
