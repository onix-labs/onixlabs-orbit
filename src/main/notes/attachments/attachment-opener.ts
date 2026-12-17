import { join } from 'node:path';

import { startsWithPdf } from '@shared/files/starts-with-pdf';
import type { Attachment } from '@shared/notes/attachment';
import type { AttachmentId } from '@shared/notes/attachment-id';
import { largestPdfShown } from '@shared/notes/largest-pdf-shown';
import { NoteAttachmentRisk } from '@shared/notes/note-attachment-risk';
import type { NotePdf } from '@shared/notes/note-pdf';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';
import type { OpenNoteAttachmentResult } from '@shared/notes/open-note-attachment-result';

import { AttachmentRisk } from '../../files/attachment-risk';
import type { AttachmentViewer } from '../../files/attachment-viewer';
import type { FileOpener } from '../../files/file-opener';
import { riskOfAttachment } from '../../files/risk-of-attachment';
import type { FileQuarantine } from '../../security/file-quarantine';
import type { NoteFiles } from '../files/note-files';
import { NotesError } from '../notes-error';
import { safeFileName } from '../export/safe-file-name';
import type { AttachmentStore } from './attachment-store';

/**
 * Lets a note's files out of Orbit's folder: opened in their default app or, for a PDF, shown in
 * Orbit's sandboxed PDF window. Either way a copy under its own name goes into a folder of Orbit's
 * own and is marked as from the internet, so the system checks it as it would a download. A file
 * that could run programs, or whose content isn't what its name says, is judged as mail's
 * attachments and downloads are, and opens only once the user has confirmed.
 */
export class AttachmentOpener {
  private readonly copies: Map<AttachmentId, Promise<string>> = new Map<AttachmentId, Promise<string>>();

  public constructor(
    private readonly attachments: AttachmentStore,
    private readonly files: NoteFiles,
    private readonly viewer: AttachmentViewer,
    private readonly opener: FileOpener,
    private readonly quarantine: FileQuarantine,
  ) {}

  /**
   * @param id The attachment.
   * @param isConfirmed Whether the user already agreed to the risk the first try named.
   * @returns Returns whether it opened, and the risk when it didn't.
   */
  public async open(id: AttachmentId, isConfirmed: boolean): Promise<OpenNoteAttachmentResult> {
    const [attachment, bytes]: readonly [Attachment, Uint8Array] = await this.require(id);
    const found: AttachmentRisk | undefined = riskOfAttachment(attachment.fileName, attachment.mediaType, bytes);
    const risk: NoteAttachmentRisk | undefined =
      found === undefined
        ? undefined
        : found === AttachmentRisk.Dangerous
          ? NoteAttachmentRisk.Dangerous
          : NoteAttachmentRisk.Mismatch;
    if (risk !== undefined && !isConfirmed) {
      return { isOpened: false, risk };
    }
    await this.opener.open(await this.copyOf(attachment, bytes));
    return risk === undefined ? { isOpened: true } : { isOpened: true, risk };
  }

  /**
   * Shows a PDF in a window of its own.
   * @param id The attachment.
   * @returns Returns `false` when it is not really a PDF, or too large to show.
   */
  public async preview(id: AttachmentId): Promise<boolean> {
    const [attachment, bytes]: readonly [Attachment, Uint8Array] = await this.require(id);
    if (!startsWithPdf(bytes) || bytes.byteLength > largestPdfShown) {
      return false;
    }
    await this.viewer.showPdf(await this.copyOf(attachment, bytes), attachment.fileName);
    return true;
  }

  /**
   * Reads a PDF for the note to draw in place. Nothing leaves Orbit's folder: the bytes go to the
   * window, which draws them with PDF.js on canvases, running no script from the file.
   * @param id The attachment.
   * @returns Returns its bytes, or why it can't be shown.
   */
  public async readPdf(id: AttachmentId): Promise<NotePdf> {
    const [attachment, bytes]: readonly [Attachment | undefined, Uint8Array | undefined] = await Promise.all([
      this.attachments.get(id),
      this.attachments.bytesOf(id),
    ]);
    if (attachment === undefined || bytes === undefined) {
      return { status: NotePdfStatus.Missing, bytes: undefined };
    }
    if (!startsWithPdf(bytes) || bytes.byteLength > largestPdfShown) {
      return { status: NotePdfStatus.Unshowable, bytes: undefined };
    }
    return { status: NotePdfStatus.Ready, bytes };
  }

  private async require(id: AttachmentId): Promise<readonly [Attachment, Uint8Array]> {
    const [attachment, bytes]: readonly [Attachment | undefined, Uint8Array | undefined] = await Promise.all([
      this.attachments.get(id),
      this.attachments.bytesOf(id),
    ]);
    if (attachment === undefined || bytes === undefined) {
      throw new NotesError('That attachment is no longer kept.');
    }
    return [attachment, bytes];
  }

  // One copy per attachment while Orbit runs; the viewer's folders go when Orbit quits.
  private async copyOf(attachment: Attachment, bytes: Uint8Array): Promise<string> {
    const known: Promise<string> | undefined = this.copies.get(attachment.id);
    if (known !== undefined) {
      return known;
    }
    const copying: Promise<string> = (async (): Promise<string> => {
      const path: string = join(await this.viewer.newFolder(), safeFileName(attachment.fileName));
      await this.files.write(path, bytes);
      await this.quarantine.mark(path);
      return path;
    })();
    this.copies.set(attachment.id, copying);
    copying.catch((): void => {
      this.copies.delete(attachment.id);
    });
    return copying;
  }
}
