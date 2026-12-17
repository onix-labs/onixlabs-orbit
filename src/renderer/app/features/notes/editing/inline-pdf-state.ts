import type { DecorationSet } from '@codemirror/view';

import type { FoundPdf } from './found-pdf';

/** The PDFs linked in a note, and how the editor draws them now. */
export interface InlinePdfState {
  /** Every link to one of the note's PDFs, in order; found again only when the text changes. */
  readonly found: ReadonlyArray<FoundPdf>;
  readonly decorations: DecorationSet;
}
