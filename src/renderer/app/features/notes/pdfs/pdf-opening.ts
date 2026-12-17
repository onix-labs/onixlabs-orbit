import type { NotePdfStatus } from '@shared/notes/note-pdf-status';

import type { PdfDocument } from './pdf-document';

/** A note's PDF as far as it could be opened. */
export interface PdfOpening {
  readonly status: NotePdfStatus;
  /** The document, when {@link status} is `Ready`. */
  readonly document: PdfDocument | undefined;
}
