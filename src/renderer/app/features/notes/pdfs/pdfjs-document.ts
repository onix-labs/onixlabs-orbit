import type { PageViewport, PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';

import type { PdfDocument } from './pdf-document';
import type { PdfPageSize } from './pdf-page-size';

/** {@link PdfDocument} over a document PDF.js opened. */
export class PdfjsDocument implements PdfDocument {
  public readonly pageCount: number;

  public constructor(private readonly document: PDFDocumentProxy) {
    this.pageCount = document.numPages;
  }

  public async pageSize(page: number): Promise<PdfPageSize> {
    const viewport: PageViewport = (await this.document.getPage(page)).getViewport({ scale: 1 });
    return { width: viewport.width, height: viewport.height };
  }

  public async drawPage(page: number, canvas: HTMLCanvasElement, width: number): Promise<void> {
    const proxy: PDFPageProxy = await this.document.getPage(page);
    const natural: PageViewport = proxy.getViewport({ scale: 1 });
    const density: number = globalThis.devicePixelRatio > 0 ? globalThis.devicePixelRatio : 1;
    const viewport: PageViewport = proxy.getViewport({ scale: (width / natural.width) * density });
    canvas.width = Math.max(1, Math.floor(viewport.width));
    canvas.height = Math.max(1, Math.floor(viewport.height));
    await proxy.render({ canvas, viewport }).promise;
  }

  public async destroy(): Promise<void> {
    await this.document.loadingTask.destroy();
  }
}
