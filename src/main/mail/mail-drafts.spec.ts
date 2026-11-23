import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import type { DraftSaveResult } from '@shared/mail/draft-save-result';
import type { MailFolder } from '@shared/mail/mail-folder';
import { MailFolderRole } from '@shared/mail/mail-folder-role';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import type { OutgoingMail } from '@shared/mail/outgoing-mail';
import type { StagedAttachment } from '@shared/mail/staged-attachment';
import type { UnsentDraft } from '@shared/mail/unsent-draft';
import { beforeEach, describe, expect, it } from 'vitest';

import { MailTestRig } from '../testing/mail-test-rig';

function writing(body: string): OutgoingMail {
  return {
    accountId: pretendAccount.id,
    mode: ComposeMode.New,
    to: [],
    cc: [],
    bcc: [],
    subject: 'Plans for Friday',
    body,
  };
}

describe('MailService drafts', (): void => {
  let rig: MailTestRig;

  beforeEach(async (): Promise<void> => {
    rig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
  });

  async function drafts(): Promise<ReadonlyArray<MailMessageSummary>> {
    const folder: MailFolder | undefined = (await rig.service.listFolders()).find(
      (candidate: MailFolder): boolean => candidate.role === MailFolderRole.Drafts,
    );
    if (folder === undefined) {
      throw new Error('No Drafts.');
    }
    return (
      await rig.service.listMessages({ folder: { accountId: folder.accountId, folderId: folder.id }, limit: 50 })
    ).filter((message: MailMessageSummary): boolean => message.subject === 'Plans for Friday');
  }

  it('saves again and again into one draft in the account', async (): Promise<void> => {
    let saved: DraftSaveResult = await rig.service.autosaveDraft({ mail: writing('One') });
    for (let save: number = 2; save <= 10; save++) {
      saved = await rig.service.autosaveDraft({
        localId: saved.localId,
        remoteId: saved.remoteId,
        mail: writing(`Save ${String(save)}`),
      });
    }

    expect(saved.isOnAccount).toBe(true);
    expect(await drafts()).toHaveLength(1);
    expect((await drafts())[0]?.preview).toContain('Save 10');
  });

  it('keeps what is being written on this computer, to carry on with after a quit', async (): Promise<void> => {
    const saved: DraftSaveResult = await rig.service.autosaveDraft({ mail: writing('Half a thought') });

    const unsent: ReadonlyArray<UnsentDraft> = await rig.service.listUnsent();

    expect(unsent.map((draft: UnsentDraft): string => draft.mail.body)).toEqual(['Half a thought']);
    expect(unsent[0]).toMatchObject({ localId: saved.localId, remoteId: saved.remoteId });
  });

  it('removes the draft, here and in the account, once the message is sent', async (): Promise<void> => {
    const saved: DraftSaveResult = await rig.service.autosaveDraft({ mail: writing('Ready') });

    await rig.service.send({
      ...writing('Ready'),
      to: [{ name: '', address: 'ada@example.com' }],
      draftLocalId: saved.localId,
      draftRemoteId: saved.remoteId,
    });

    expect(await drafts()).toHaveLength(0);
    expect(await rig.service.listUnsent()).toEqual([]);
  });

  it('removes the draft, here and in the account, when it is discarded', async (): Promise<void> => {
    const saved: DraftSaveResult = await rig.service.autosaveDraft({ mail: writing('Never mind') });

    await rig.service.discardDraft({ accountId: pretendAccount.id, localId: saved.localId });

    expect(await drafts()).toHaveLength(0);
    expect(await rig.service.listUnsent()).toEqual([]);
  });

  it('never keeps staged files with a draft kept here, as they are gone after a quit', async (): Promise<void> => {
    const file: StagedAttachment = rig.service.stageAttachment({
      name: 'a.txt',
      contentType: 'text/plain',
      bytes: new Uint8Array([1]),
    });

    await rig.service.autosaveDraft({ mail: { ...writing('With a file'), attachments: [file.id] } });

    expect((await rig.service.listUnsent())[0]?.mail.attachments).toBeUndefined();
  });
});
