import type { AttachmentId } from '@shared/notes/attachment-id';

import type { PdfOpening } from './pdf-opening';

/**
 * What a PDF drawn in a note (see `PdfBox`) asks of the page around it. Every `open` is matched by
 * a `close` once the box is gone, so the document can be let go.
 */
export interface NotePdfs {
  open(id: AttachmentId): Promise<PdfOpening>;
  close(id: AttachmentId): void;
  /** Opens the PDF in Orbit's PDF window. */
  showFullSize(id: AttachmentId): void;
}
