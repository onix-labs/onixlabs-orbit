import { pretendAccount } from '@shared/accounts/pretend-account';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { MailFolder } from '@shared/mail/mail-folder';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailAttachmentId } from '@shared/mail/mail-attachment-id';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';
import { MailAttachmentsTooLargeError } from './errors/mail-attachments-too-large-error';
import { MailNotFoundError } from './errors/mail-not-found-error';
import { MailUnsupportedError } from './errors/mail-unsupported-error';
import { StagedAttachmentMissingError } from './errors/staged-attachment-missing-error';

describe('MailService', (): void => {
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
  });

  async function folder(role: MailFolderRole): Promise<MailFolder> {
    const found: MailFolder | undefined = (await rig.service.listFolders()).find(
      (candidate: MailFolder): boolean => candidate.role === role,
    );
    if (found === undefined) {
      throw new Error(`No ${role} folder.`);
    }
    return found;
  }

  async function inboxMessage(subject: string): Promise<MailMessageSummary> {
    const found: MailMessageSummary | undefined = (await rig.service.listMessages({ limit: 100 })).find(
      (message: MailMessageSummary): boolean => message.subject.includes(subject),
    );
    if (found === undefined) {
      throw new Error(`No message about ${subject}.`);
    }
    return found;
  }

  it('syncs the pretend account on first use and lists the unified inbox, newest first', async (): Promise<void> => {
    const messages: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({ limit: 100 });
    expect(messages.length).toBeGreaterThan(8);
    const times: Array<string> = messages.map((message: MailMessageSummary): string => message.receivedAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(await rig.service.unreadCount()).toBe((await folder(MailFolderRole.Inbox)).unreadCount);
  });

  it('opens a message, finding its meeting link and invitation, and keeps the body', async (): Promise<void> => {
    const invite: MailMessageSummary = await inboxMessage('Design sync');
    const message: MailMessage = await rig.service.getMessage({ accountId: invite.accountId, messageId: invite.id });
    expect(message.meetingLinks).toEqual(['https://meet.google.com/xvd-qpmz-kte']);
    expect(message.invitationUid).toBe('7kq2m9design-sync-2026-11-26@google.com');
    expect(message.remoteImagesAllowed).toBe(false);
    await expect(rig.cache.getDetail(invite.accountId, invite.id)).resolves.toBeDefined();
  });

  it('searches subjects, senders and opened bodies', async (): Promise<void> => {
    const dinner: MailMessageSummary = await inboxMessage('Dinner');
    await rig.service.getMessage({ accountId: dinner.accountId, messageId: dinner.id });
    const found: ReadonlyArray<MailMessageSummary> = await rig.service.search({ query: 'lebanese mill', limit: 10 });
    expect(found.map((message: MailMessageSummary): string => message.id)).toEqual([dinner.id]);
    expect((await rig.service.search({ query: 'priya', limit: 10 })).length).toBeGreaterThan(0);
  });

  it('marks read, flags, archives and deletes, keeping counts right', async (): Promise<void> => {
    const phishing: MailMessageSummary = await inboxMessage('limited');
    const unreadBefore: number = await rig.service.unreadCount();
    await rig.service.markRead({ accountId: phishing.accountId, messageId: phishing.id, isRead: true });
    expect(await rig.service.unreadCount()).toBe(unreadBefore - 1);
    await rig.service.flag({ accountId: phishing.accountId, messageId: phishing.id, isFlagged: true });
    await rig.service.delete({ accountId: phishing.accountId, messageId: phishing.id });
    const trash: MailFolder = await folder(MailFolderRole.Trash);
    const inTrash: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({
      folder: { accountId: trash.accountId, folderId: trash.id },
      limit: 50,
    });
    expect(inTrash.find((message: MailMessageSummary): boolean => message.id === phishing.id)?.isFlagged).toBe(true);
    await rig.service.delete({ accountId: phishing.accountId, messageId: phishing.id });
    await expect(rig.cache.getSummary(phishing.accountId, phishing.id)).resolves.toBeUndefined();

    const dinner: MailMessageSummary = await inboxMessage('Dinner');
    await rig.service.archive({ accountId: dinner.accountId, messageId: dinner.id });
    expect((await rig.cache.getSummary(dinner.accountId, dinner.id))?.folderId).toBe(
      (await folder(MailFolderRole.Archive)).id,
    );
    expect(rig.changes.length).toBeGreaterThan(0);
  });

  it('sends a reply into Sent and saves a draft into Drafts', async (): Promise<void> => {
    const dinner: MailMessageSummary = await inboxMessage('Dinner');
    await rig.service.send({
      accountId: pretendAccount.id,
      mode: ComposeMode.Reply,
      original: dinner.id,
      to: [dinner.from],
      cc: [],
      bcc: [],
      subject: 'Re: Dinner on Saturday?',
      body: 'Sounds great!',
    });
    await rig.synchronizer.syncAll();
    const sent: MailFolder = await folder(MailFolderRole.Sent);
    const sentMessages: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({
      folder: { accountId: sent.accountId, folderId: sent.id },
      limit: 50,
    });
    expect(
      sentMessages.some((message: MailMessageSummary): boolean => message.subject === 'Re: Dinner on Saturday?'),
    ).toBe(true);

    await rig.service.saveDraft({
      accountId: pretendAccount.id,
      mode: ComposeMode.New,
      to: [],
      cc: [],
      bcc: [],
      subject: 'Half-written',
      body: 'Later',
    });
    const drafts: MailFolder = await folder(MailFolderRole.Drafts);
    const draftMessages: ReadonlyArray<MailMessageSummary> = await rig.service.listMessages({
      folder: { accountId: drafts.accountId, folderId: drafts.id },
      limit: 50,
    });
    expect(draftMessages.some((message: MailMessageSummary): boolean => message.subject === 'Half-written')).toBe(true);
  });

  it('sends staged files with a message, and lets them go once sent', async (): Promise<void> => {
    const file: StagedAttachment = rig.service.stageAttachment({
      name: 'plan.txt',
      contentType: 'text/plain',
      bytes: new TextEncoder().encode('The plan'),
    });
    const mail: OutgoingMail = {
      accountId: pretendAccount.id,
      mode: ComposeMode.New,
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'With a file',
      body: 'Attached.',
      attachments: [file.id],
    };

    await rig.service.send(mail);
    await rig.synchronizer.syncAll();

    const sent: MailFolder = await folder(MailFolderRole.Sent);
    const found: MailMessageSummary | undefined = (
      await rig.service.listMessages({ folder: { accountId: sent.accountId, folderId: sent.id }, limit: 50 })
    ).find((message: MailMessageSummary): boolean => message.subject === 'With a file');
    if (found === undefined) {
      throw new Error('Not sent.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: found.accountId, messageId: found.id });
    expect(message.attachments.map((attachment: MailAttachment): string => attachment.name)).toEqual(['plan.txt']);
    await expect(rig.service.send(mail)).rejects.toBeInstanceOf(StagedAttachmentMissingError);
  });

  it('sends a picture inside the body, and refuses one that could carry a script', async (): Promise<void> => {
    const png: StagedAttachment = rig.service.stageAttachment({
      name: 'chart.png',
      contentType: 'image/png',
      bytes: new Uint8Array([137, 80, 78, 71]),
    });
    const svg: StagedAttachment = rig.service.stageAttachment({
      name: 'logo.svg',
      contentType: 'image/svg+xml',
      bytes: new TextEncoder().encode('<svg onload="alert(1)"/>'),
    });
    const mail: OutgoingMail = {
      accountId: pretendAccount.id,
      mode: ComposeMode.New,
      to: [{ name: '', address: 'ada@example.com' }],
      cc: [],
      bcc: [],
      subject: 'A chart',
      body: `![chart](cid:${png.id})`,
      inlineImages: [png.id],
    };

    await expect(
      rig.service.send({ ...mail, body: `![logo](cid:${svg.id})`, inlineImages: [svg.id] }),
    ).rejects.toBeInstanceOf(MailUnsupportedError);
    await rig.service.send(mail);
    await rig.synchronizer.syncAll();
    const sent: MailFolder = await folder(MailFolderRole.Sent);
    const found: MailMessageSummary | undefined = (
      await rig.service.listMessages({ folder: { accountId: sent.accountId, folderId: sent.id }, limit: 50 })
    ).find((message: MailMessageSummary): boolean => message.subject === 'A chart');
    if (found === undefined) {
      throw new Error('Not sent.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: found.accountId, messageId: found.id });
    expect(message.body.content).toContain(`src="cid:${png.id}@orbit"`);
    expect(message.attachments).toMatchObject([{ name: 'chart.png', isInline: true }]);
    expect(message.hasAttachments).toBe(false);
  });

  it('forwards the original’s files the user kept, and only files the original has', async (): Promise<void> => {
    const invoice: MailMessageSummary = await inboxMessage('Invoice');
    const original: MailMessage = await rig.service.getMessage({ accountId: invoice.accountId, messageId: invoice.id });
    const pdf: MailAttachmentId | undefined = original.attachments[0]?.id;
    if (pdf === undefined) {
      throw new Error('No attachment.');
    }
    const forward: OutgoingMail = {
      accountId: pretendAccount.id,
      mode: ComposeMode.Forward,
      original: invoice.id,
      to: [{ name: '', address: 'accounts@example.com' }],
      cc: [],
      bcc: [],
      subject: 'Fwd: Invoice',
      body: 'For the books.',
      forwardedAttachments: [pdf],
    };
    const other: MailMessageSummary = await inboxMessage('Design sync');
    const invite: MailMessage = await rig.service.getMessage({ accountId: other.accountId, messageId: other.id });
    const ics: MailAttachmentId | undefined = invite.attachments[0]?.id;
    if (ics === undefined) {
      throw new Error('No invitation.');
    }

    await expect(rig.service.send({ ...forward, forwardedAttachments: [ics] })).rejects.toBeInstanceOf(
      MailNotFoundError,
    );
    await expect(rig.service.send({ ...forward, mode: ComposeMode.Reply })).rejects.toBeInstanceOf(
      MailUnsupportedError,
    );
    await rig.service.send(forward);
    await rig.synchronizer.syncAll();

    const sent: MailFolder = await folder(MailFolderRole.Sent);
    const found: MailMessageSummary | undefined = (
      await rig.service.listMessages({ folder: { accountId: sent.accountId, folderId: sent.id }, limit: 50 })
    ).find((message: MailMessageSummary): boolean => message.subject === 'Fwd: Invoice');
    if (found === undefined) {
      throw new Error('Not sent.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: found.accountId, messageId: found.id });
    expect(message.attachments.map((attachment: MailAttachment): string => attachment.name)).toEqual([
      'INV-2026-1042.pdf',
    ]);
  });

  it('refuses files that add up to more than the account takes, sending nothing', async (): Promise<void> => {
    const big: Uint8Array = new Uint8Array(13 * 1024 * 1024);
    const first: StagedAttachment = rig.service.stageAttachment({ name: 'a', contentType: 'text/plain', bytes: big });
    const second: StagedAttachment = rig.service.stageAttachment({ name: 'b', contentType: 'text/plain', bytes: big });

    await expect(
      rig.service.send({
        accountId: pretendAccount.id,
        mode: ComposeMode.New,
        to: [{ name: '', address: 'ada@example.com' }],
        cc: [],
        bcc: [],
        subject: 'Too big',
        body: '',
        attachments: [first.id, second.id],
      }),
    ).rejects.toBeInstanceOf(MailAttachmentsTooLargeError);
  });

  it('announces unread mail first seen after the inbox caught up, however old its date', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    const inbox: MailFolder = await folder(MailFolderRole.Inbox);
    const old: MailMessageSummary = await inboxMessage('Dinner');
    await rig.service.markRead({ accountId: old.accountId, messageId: old.id, isRead: false });
    await rig.cache.delete({ ...old, isRead: false });

    await rig.synchronizer.syncFolder(pretendAccount, inbox);

    expect(rig.events.map((event: OrbitEvent): unknown => event.details['subject'])).toContain('Dinner on Saturday?');
  });

  it('announces new mail once the inbox was synced, naming an invitation by its UID', async (): Promise<void> => {
    await rig.synchronizer.syncAll();
    expect(rig.events).toHaveLength(0);
    await rig.synchronizer.syncAll();
    expect(rig.events).toHaveLength(1);
    expect(rig.events[0]).toMatchObject({
      kind: 'mail.message-received',
      details: { subject: 'Quick question about the budget', hasInvitation: false, meetingLinks: [] },
    });
    await rig.synchronizer.syncAll();
    expect(rig.events[1]).toMatchObject({
      details: { meetingLinks: ['https://contoso.zoom.us/j/93812004417?pwd=dGVzdA'] },
    });
    expect(rig.events[1]?.subjectKey).toBe(rig.events[1]?.details['messageId']);
    expect(String(rig.events[1]?.details['messageLink'])).toMatch(/^orbit:\/\/mail\/message\?account=.+&message=.+$/);
  });

  it('saves an attachment through the saver and trusts a sender’s pictures', async (): Promise<void> => {
    const invoice: MailMessageSummary = await inboxMessage('Invoice');
    const message: MailMessage = await rig.service.getMessage({ accountId: invoice.accountId, messageId: invoice.id });
    const pdf: MailAttachmentId | undefined = message.attachments[0]?.id;
    if (pdf === undefined) {
      throw new Error('No attachment.');
    }
    await expect(
      rig.service.saveAttachment({ accountId: invoice.accountId, messageId: invoice.id, attachmentId: pdf }),
    ).resolves.toEqual({ fileName: 'INV-2026-1042.pdf' });
    await rig.service.allowSenderImages(invoice.from.address.toUpperCase());
    await expect(
      rig.service.getMessage({ accountId: invoice.accountId, messageId: invoice.id }),
    ).resolves.toMatchObject({
      remoteImagesAllowed: true,
    });
  });

  it('forgets everything about an account when asked', async (): Promise<void> => {
    await rig.service.listMessages({ limit: 10 });
    await rig.cache.clearAccount(pretendAccount.id);
    expect(await rig.cache.listFolders()).toHaveLength(0);
    expect(await rig.cache.search('priya', undefined, 10)).toHaveLength(0);
  });
});
