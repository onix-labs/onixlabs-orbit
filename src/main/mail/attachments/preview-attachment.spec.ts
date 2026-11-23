import { pretendAccount } from '@shared/accounts/pretend-account';
import type { AttachmentPreview } from '@shared/mail/attachment-preview';
import { AttachmentPreviewKind } from '@shared/mail/attachment-preview-kind';
import type { MailAttachment } from '@shared/mail/mail-attachment';
import { mailAttachmentIdSchema } from '@shared/mail/mail-attachment-id-schema';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

import { MailTestRig } from '../../testing/mail-test-rig';
import { readableText } from './readable-text';

async function attachmentOf(rig: MailTestRig, words: string, subject: string): Promise<[MailMessage, MailAttachment]> {
  const summary: MailMessageSummary | undefined = (await rig.service.search({ query: words, limit: 10 })).find(
    (message: MailMessageSummary): boolean => message.subject === subject,
  );
  if (summary === undefined) {
    throw new Error(`No ${subject}.`);
  }
  const message: MailMessage = await rig.service.getMessage({ accountId: pretendAccount.id, messageId: summary.id });
  const file: MailAttachment | undefined = message.attachments[0];
  if (file === undefined) {
    throw new Error('No attachment.');
  }
  return [message, file];
}

describe('previewing attachments', (): void => {
  it('previews text as text, a picture as a picture and a PDF in a window of its own', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const [roadmap, csv]: [MailMessage, MailAttachment] = await attachmentOf(rig, 'roadmap', 'Q4 roadmap review');
    const [kickoff, picture]: [MailMessage, MailAttachment] = await attachmentOf(
      rig,
      'kickoff',
      'Project kickoff on Monday',
    );
    const [invoice, pdf]: [MailMessage, MailAttachment] = await attachmentOf(rig, 'invoice', 'Invoice INV-2026-1042');

    const text: AttachmentPreview = await rig.service.previewAttachment({ ...ref(roadmap), attachmentId: csv.id });
    const image: AttachmentPreview = await rig.service.previewAttachment({ ...ref(kickoff), attachmentId: picture.id });
    const document: AttachmentPreview = await rig.service.previewAttachment({ ...ref(invoice), attachmentId: pdf.id });

    expect(text.kind).toBe(AttachmentPreviewKind.Text);
    expect(text.text).toContain('Offline sync');
    expect(image.kind).toBe(AttachmentPreviewKind.Image);
    expect(image.dataUrl?.startsWith('data:image/png;base64,')).toBe(true);
    expect(document.kind).toBe(AttachmentPreviewKind.Pdf);
    expect(rig.viewer.pdfs).toHaveLength(1);
    expect(rig.viewer.pdfs[0]?.endsWith('INV-2026-1042.pdf')).toBe(true);
  });

  it('drags an attachment out as a file in Orbit’s own folder, fetched once', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const [invoice, pdf]: [MailMessage, MailAttachment] = await attachmentOf(rig, 'invoice', 'Invoice INV-2026-1042');

    await rig.service.prepareDrag({ ...ref(invoice), attachmentId: pdf.id });
    await rig.service.dragAttachment({ ...ref(invoice), attachmentId: pdf.id }, 9);

    expect(rig.viewer.dragged).toHaveLength(1);
    const [path, sender]: [string, number] = rig.viewer.dragged[0] ?? ['', 0];
    expect(sender).toBe(9);
    expect((await readFile(path, 'utf8')).startsWith('%PDF')).toBe(true);
  });

  it('never previews a program, an SVG or binary dressed as text', (): void => {
    const file: (name: string, contentType: string) => MailAttachment = (
      name: string,
      contentType: string,
    ): MailAttachment => ({
      id: mailAttachmentIdSchema.parse('a1'),
      name,
      contentType,
      size: 10,
      isInline: false,
    });
    expect(readableText(file('notes.txt', 'text/plain'), Buffer.from('MZ\u0000\u0001binary'))).toBeUndefined();
    expect(readableText(file('logo.svg', 'image/svg+xml'), Buffer.from('<svg onload="x()"/>'))).toBeUndefined();
    expect(readableText(file('broken.txt', 'text/plain'), Uint8Array.from([0xff, 0xfe, 0xfd]))).toBeUndefined();
    expect(readableText(file('notes.txt', 'text/plain'), Buffer.from('Hello\n\tthere'))).toBe('Hello\n\tthere');
  });
});

function ref(message: MailMessage): { accountId: MailMessage['accountId']; messageId: MailMessage['id'] } {
  return { accountId: message.accountId, messageId: message.id };
}
