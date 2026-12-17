import type { PdfDocument } from '../pdf-document';
import type { PdfEngine } from '../pdf-engine';
import { FakePdfDocument } from './fake-pdf-document';

/**
 * A {@link PdfEngine} that opens any PDF as a few blank pages, and refuses a file holding
 * `locked`, as PDF.js refuses one with a password. It never loads PDF.js.
 */
export class FakePdfEngine implements PdfEngine {
  public readonly opened: Array<FakePdfDocument> = [];

  public constructor(private readonly pageCount: number = 3) {}

  public async open(bytes: Uint8Array): Promise<PdfDocument> {
    if (new TextDecoder().decode(bytes).includes('locked')) {
      throw new Error('Password required.');
    }
    const document: FakePdfDocument = new FakePdfDocument(this.pageCount);
    this.opened.push(document);
    return Promise.resolve(document);
  }
}
