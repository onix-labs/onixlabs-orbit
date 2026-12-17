import type { AttachmentId } from '@shared/notes/attachment-id';
import { NotePdfStatus } from '@shared/notes/note-pdf-status';

import type { NotePdfs } from '../note-pdfs';
import type { PdfOpening } from '../pdf-opening';
import { FakePdfDocument } from './fake-pdf-document';

/**
 * {@link NotePdfs} for tests: every PDF has three pages unless told otherwise, and it records
 * what was opened, closed and shown full size.
 */
export class RecordingPdfs implements NotePdfs {
  public readonly opened: Array<AttachmentId> = [];
  public readonly closed: Array<AttachmentId> = [];
  public readonly shownFullSize: Array<AttachmentId> = [];
  public readonly documents: Map<AttachmentId, FakePdfDocument> = new Map<AttachmentId, FakePdfDocument>();
  public readonly statuses: Map<AttachmentId, NotePdfStatus> = new Map<AttachmentId, NotePdfStatus>();

  public async open(id: AttachmentId): Promise<PdfOpening> {
    this.opened.push(id);
    const status: NotePdfStatus = this.statuses.get(id) ?? NotePdfStatus.Ready;
    if (status !== NotePdfStatus.Ready) {
      return Promise.resolve({ status, document: undefined });
    }
    const document: FakePdfDocument = this.documents.get(id) ?? new FakePdfDocument(3);
    this.documents.set(id, document);
    return Promise.resolve({ status, document });
  }

  public close(id: AttachmentId): void {
    this.closed.push(id);
  }

  public showFullSize(id: AttachmentId): void {
    this.shownFullSize.push(id);
  }
}
