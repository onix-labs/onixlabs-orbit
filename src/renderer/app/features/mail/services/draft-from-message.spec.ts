import { pretendAccount } from '@shared/accounts/pretend-account';
import { ComposeMode } from '@shared/mail/compose-mode';
import { MailBodyKind } from '@shared/mail/mail-body-kind';
import { mailFolderIdSchema } from '@shared/mail/mail-folder-id-schema';
import type { MailMessage } from '@shared/mail/mail-message';
import { mailMessageIdSchema } from '@shared/mail/mail-message-id-schema';
import { mailThreadIdSchema } from '@shared/mail/mail-thread-id-schema';
import { describe, expect, it } from 'vitest';

import type { ComposeDraft } from './compose-draft';
import { draftFromMessage } from './draft-from-message';
import { mailEditorHtml } from './mail-editor-html';

const draft: MailMessage = {
  accountId: pretendAccount.id,
  id: mailMessageIdSchema.parse('draft-message-1'),
  folderId: mailFolderIdSchema.parse('drafts'),
  threadId: mailThreadIdSchema.parse('thread-1'),
  from: { name: 'You', address: 'you@orbit.example' },
  to: [{ name: 'Ada', address: 'ada@example.com' }],
  cc: [],
  replyTo: [],
  subject: 'Started on the web',
  preview: '',
  receivedAt: '2026-11-20T08:00:00.000Z',
  isRead: true,
  isFlagged: false,
  hasAttachments: false,
  body: {
    kind: MailBodyKind.Html,
    content: '<p>Started <b>here</b><script>steal()</script><img src="https://tracker.example/p.gif"></p>',
  },
  attachments: [],
  meetingLinks: [],
  invitationUid: undefined,
  remoteImagesAllowed: false,
};

describe('draftFromMessage', (): void => {
  it('opens a draft from Drafts with its recipients and text, to send as itself', (): void => {
    const opened: ComposeDraft = draftFromMessage(draft);

    expect(opened).toMatchObject({
      mode: ComposeMode.New,
      to: 'Ada <ada@example.com>',
      subject: 'Started on the web',
      body: 'Started **here**',
      remoteId: 'draft-message-1',
    });
  });

  it('never brings a draft’s scripts or remote pictures into the compose window', (): void => {
    const shown: string = mailEditorHtml(draftFromMessage(draft).body);

    expect(shown).not.toMatch(/<script|steal|<img|tracker\.example/);
  });
});
