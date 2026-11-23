import { pretendAccount } from '@shared/accounts/pretend-account';
import { AttachmentOpenRisk } from '@shared/mail/attachment-open-risk';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OpenAttachmentResult } from '@shared/mail/open-attachment-result';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';

describe('opening attachments', (): void => {
  async function invoice(rig: MailTestRig): Promise<[MailMessage, MailAttachment]> {
    await rig.synchronizer.syncAll();
    const summary: MailMessageSummary | undefined = (await rig.service.search({ query: 'invoice', limit: 5 }))[0];
    if (summary === undefined) {
      throw new Error('No invoice.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: pretendAccount.id, messageId: summary.id });
    const file: MailAttachment | undefined = message.attachments[0];
    if (file === undefined) {
      throw new Error('No attachment.');
    }
    return [message, file];
  }

  it('opens an ordinary file at once, saved to Downloads first', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    const [message, file]: [MailMessage, MailAttachment] = await invoice(rig);

    const result: OpenAttachmentResult = await rig.service.openAttachment(
      {
        attachment: { accountId: message.accountId, messageId: message.id, attachmentId: file.id },
        isConfirmed: false,
      },
      (): void => undefined,
      new AbortController().signal,
    );

    expect(result).toEqual({ isOpened: true, fileName: 'INV-2026-1042.pdf' });
    expect(rig.files.opened).toEqual(['/downloads/INV-2026-1042.pdf']);
  });

  it('holds back a script dressed as a PDF until the user confirms, then opens the same file', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const junk: MailFolder | undefined = (await rig.service.listFolders()).find(
      (folder: MailFolder): boolean => folder.role === MailFolderRole.Junk,
    );
    const prize: MailMessageSummary | undefined =
      junk === undefined
        ? undefined
        : (await rig.service.listMessages({ folder: { accountId: junk.accountId, folderId: junk.id }, limit: 5 }))[0];
    if (prize === undefined) {
      throw new Error('No junk.');
    }
    const message: MailMessage = await rig.service.getMessage({ accountId: prize.accountId, messageId: prize.id });
    const form: MailAttachment | undefined = message.attachments[0];
    if (form === undefined) {
      throw new Error('No claim form.');
    }
    const attachment: {
      accountId: MailMessage['accountId'];
      messageId: MailMessage['id'];
      attachmentId: MailAttachment['id'];
    } = {
      accountId: message.accountId,
      messageId: message.id,
      attachmentId: form.id,
    };
    const signal: AbortSignal = new AbortController().signal;

    const first: OpenAttachmentResult = await rig.service.openAttachment(
      { attachment, isConfirmed: false },
      (): void => undefined,
      signal,
    );
    expect(first).toEqual({ isOpened: false, fileName: 'claim-form.pdf', risk: AttachmentOpenRisk.Dangerous });
    expect(rig.files.opened).toEqual([]);

    const second: OpenAttachmentResult = await rig.service.openAttachment(
      { attachment, isConfirmed: true },
      (): void => undefined,
      signal,
    );
    expect(second.isOpened).toBe(true);
    expect(rig.files.opened).toEqual(['/downloads/claim-form.pdf']);
    expect(rig.saver.saved).toEqual(['claim-form.pdf']);
  });

  it('saves every file of a message with Save All, and reports progress while saving', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    const [message, file]: [MailMessage, MailAttachment] = await invoice(rig);
    const seen: Array<number> = [];

    await rig.service.saveAttachment(
      { accountId: message.accountId, messageId: message.id, attachmentId: file.id },
      (received: number): void => {
        seen.push(received);
      },
    );
    const all: { readonly fileNames: ReadonlyArray<string> } = await rig.service.saveAllAttachments({
      accountId: message.accountId,
      messageId: message.id,
    });

    expect(seen.at(-1)).toBeGreaterThan(0);
    expect(all.fileNames).toEqual(['INV-2026-1042.pdf']);
  });
});
