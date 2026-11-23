import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailFolderRef } from '@shared/mail/mail-folder-ref';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { ScheduledMail } from '@shared/mail/scheduled-mail';
import type { SnoozedMail } from '@shared/mail/snoozed-mail';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';
import { MailOutboxStore } from './mail-outbox-store';
import { SendOutcome } from './send-outcome';
import type { SendReceipt } from './send-receipt';

function mail(subject: string, sendAt?: string): OutgoingMail {
  return {
    accountId: pretendAccount.id,
    mode: ComposeMode.New,
    to: [{ name: '', address: 'ada@example.com' }],
    cc: [],
    bcc: [],
    subject,
    body: 'Hello',
    ...(sendAt === undefined ? {} : { sendAt }),
  };
}

describe('undo send, send later and snooze', (): void => {
  let rig: MailTestRig;
  let sent: MailFolderRef;
  let inbox: MailFolderRef;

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
    sent = refOf(MailFolderRole.Sent);
    inbox = refOf(MailFolderRole.Inbox);
  });

  function inSent(subject: string): boolean {
    return rig.offline.mailbox
      .messages(sent.folderId)
      .some((message: MailMessageSummary): boolean => message.subject === subject);
  }

  it('sends nothing when the send is undone within the window', async (): Promise<void> => {
    const receipt: SendReceipt = await rig.service.send(mail('Oops'), 10);
    expect(receipt.outcome).toBe(SendOutcome.Held);
    expect(inSent('Oops')).toBe(false);

    await expect(rig.service.cancelHeld(receipt.heldId ?? 0)).resolves.toBe(true);
    rig.offline.advance(60_000);
    await rig.service.runOutbox();

    expect(inSent('Oops')).toBe(false);
    expect(await rig.offline.outbox.count()).toBe(0);
  });

  it('sends a held message once its window passes, and keeps it through a quit until then', async (): Promise<void> => {
    const receipt: SendReceipt = await rig.service.send(mail('On its way'), 10);
    await rig.service.runOutbox();
    expect(inSent('On its way')).toBe(false);
    expect(await new MailOutboxStore(rig.offline.database, (): number => 0).count()).toBe(1);

    rig.offline.advance(11_000);
    await rig.service.runOutbox();

    expect(inSent('On its way')).toBe(true);
    await expect(rig.service.cancelHeld(receipt.heldId ?? 0)).resolves.toBe(false);
  });

  it('holds a message to send later where the service can’t, lists it, and lets it be edited', async (): Promise<void> => {
    const later: string = new Date(Date.parse('2026-11-20T11:00:00.000Z')).toISOString();
    const receipt: SendReceipt = await rig.service.send(mail('Tomorrow’s agenda', later), 10);
    expect(receipt).toMatchObject({ outcome: SendOutcome.Scheduled, isHeldByOrbit: true });

    const scheduled: ReadonlyArray<ScheduledMail> = await rig.service.listScheduled();
    expect(scheduled).toEqual([
      expect.objectContaining({ subject: 'Tomorrow’s agenda', sendAt: later, isHeldByOrbit: true }),
    ]);
    const kept: UnsentDraft | null = await rig.service.cancelScheduled({
      id: scheduled[0]?.id ?? '',
      keepAsDraft: true,
    });

    expect(kept?.mail.subject).toBe('Tomorrow’s agenda');
    expect(kept?.mail.sendAt).toBeUndefined();
    expect(await rig.service.listScheduled()).toEqual([]);
    expect((await rig.service.listUnsent()).map((draft: UnsentDraft): string => draft.mail.subject)).toContain(
      'Tomorrow’s agenda',
    );
  });

  it('sends a message set for later at its time', async (): Promise<void> => {
    await rig.service.send(mail('At eleven', new Date(Date.parse('2026-11-20T11:00:00.000Z')).toISOString()));
    rig.offline.advance(60 * 60 * 1000);
    await rig.service.runOutbox();
    expect(inSent('At eleven')).toBe(false);

    rig.offline.advance(60 * 60 * 1000 + 1000);
    await rig.service.runOutbox();
    expect(inSent('At eleven')).toBe(true);
  });

  it('snoozes a message out of the inbox and brings it back unread, saying when it is late', async (): Promise<void> => {
    const message: MailMessageSummary | undefined = (await rig.service.listMessages({ folder: inbox, limit: 50 })).find(
      (candidate: MailMessageSummary): boolean => candidate.isRead,
    );
    if (message === undefined) {
      throw new Error('No read mail.');
    }
    await rig.service.snooze({
      accountId: message.accountId,
      messageId: message.id,
      until: new Date(Date.parse('2026-11-20T10:00:00.000Z')).toISOString(),
    });
    const ids: () => Promise<ReadonlyArray<string>> = async (): Promise<ReadonlyArray<string>> =>
      (await rig.service.listMessages({ folder: inbox, limit: 50 })).map(
        (candidate: MailMessageSummary): string => candidate.id,
      );
    expect(await ids()).not.toContain(message.id);
    expect((await rig.service.listSnoozed()).map((snoozed: SnoozedMail): string => snoozed.subject)).toEqual([
      message.subject,
    ]);

    rig.offline.advance(30 * 60 * 1000);
    await rig.service.wakeSnoozed();
    expect(await ids()).not.toContain(message.id);

    rig.offline.advance(2 * 60 * 60 * 1000);
    await rig.service.wakeSnoozed();

    const back: MailMessageSummary | undefined = (await rig.service.listMessages({ folder: inbox, limit: 50 })).find(
      (candidate: MailMessageSummary): boolean => candidate.subject === message.subject,
    );
    expect(back?.isRead).toBe(false);
    expect(await rig.service.listSnoozed()).toEqual([]);
    expect(rig.offline.refused[0]).toContain('came back from its snooze late');
  });

  it('refuses a snooze that ends in the past', async (): Promise<void> => {
    const message: MailMessageSummary | undefined = (await rig.service.listMessages({ folder: inbox, limit: 1 }))[0];
    if (message === undefined) {
      throw new Error('No mail.');
    }
    await expect(
      rig.service.snooze({ accountId: message.accountId, messageId: message.id, until: '2020-01-01T00:00:00.000Z' }),
    ).rejects.toThrow('A snooze ends in the future.');
  });
});
