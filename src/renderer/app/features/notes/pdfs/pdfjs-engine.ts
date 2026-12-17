import { Injectable } from '@angular/core';
import type { PDFDocumentProxy } from 'pdfjs-dist';

import type { PdfDocument } from './pdf-document';
import type { PdfEngine } from './pdf-engine';
import type { Pdfjs } from './pdfjs';
import { PdfjsDocument } from './pdfjs-document';

/** Where the build puts PDF.js's worker and data (see `angular.json`), under Orbit's own origin. */
const assets: string = 'pdfjs/';

/**
 * {@link PdfEngine} with PDF.js (Mozilla, Apache-2.0), drawing pages on canvases. It is loaded
 * only when the first PDF scrolls into view, and parses files in a worker, so typing never waits
 * for it. Nothing about it needs the content security policy loosened: the worker, fonts, CMaps
 * and image decoders come from Orbit's own origin (`script-src 'self'`, `connect-src 'self'`);
 * WebAssembly is off (`useWasm: false`) so the plain-script decoders are used instead of asking
 * for `'wasm-unsafe-eval'`; and no script in a PDF ever runs, as PDF.js has no script engine
 * outside its viewer, which Orbit does not use. Links and form fields are not drawn as controls.
 */
@Injectable()
export class PdfjsEngine implements PdfEngine {
  private library: Promise<Pdfjs> | undefined = undefined;

  public async open(bytes: Uint8Array): Promise<PdfDocument> {
    const pdfjs: Pdfjs = await this.load();
    const base: string = new URL(assets, document.baseURI).href;
    const opened: PDFDocumentProxy = await pdfjs.getDocument({
      data: bytes,
      useWasm: false,
      wasmUrl: `${base}wasm/`,
      standardFontDataUrl: `${base}standard_fonts/`,
      cMapUrl: `${base}cmaps/`,
      cMapPacked: true,
      enableXfa: false,
    }).promise;
    return new PdfjsDocument(opened);
  }

  private async load(): Promise<Pdfjs> {
    this.library ??= (async (): Promise<Pdfjs> => {
      const pdfjs: Pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = new URL(`${assets}pdf.worker.min.mjs`, document.baseURI).href;
      return pdfjs;
    })();
    try {
      return await this.library;
    } catch (error: unknown) {
      this.library = undefined;
      throw error;
    }
  }
}
