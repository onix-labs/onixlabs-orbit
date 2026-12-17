import type { PdfOpening } from './pdf-opening';

/** A PDF the library has opened, and how many boxes show it now. */
export interface PdfEntry {
  readonly opening: Promise<PdfOpening>;
  users: number;
}
