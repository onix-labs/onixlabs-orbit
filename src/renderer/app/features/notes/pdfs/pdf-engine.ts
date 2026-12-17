import { Injectable } from '@angular/core';

import type { PdfDocument } from './pdf-document';
import { PdfjsEngine } from './pdfjs-engine';

/** What reads a PDF's bytes and draws its pages: PDF.js in Orbit, a fake in tests. */
@Injectable({ providedIn: 'root', useClass: PdfjsEngine })
export abstract class PdfEngine {
  /**
   * @param bytes The file. It may be handed over to the engine and not be usable afterwards.
   * @returns Returns the document; rejects when the file can't be read (damaged, or locked with a password).
   */
  public abstract open(bytes: Uint8Array): Promise<PdfDocument>;
}
