import type { PdfPageSize } from './pdf-page-size';

/** A PDF opened for drawing in a note. Pages count from 1. */
export interface PdfDocument {
  readonly pageCount: number;
  pageSize(page: number): Promise<PdfPageSize>;
  /**
   * Draws a page onto a canvas, sharp at the screen's pixel density.
   * @param page The page.
   * @param canvas Where to draw it.
   * @param width The width it is shown at, in CSS pixels.
   */
  drawPage(page: number, canvas: HTMLCanvasElement, width: number): Promise<void>;
  /** Lets go of the file and everything drawn from it. */
  destroy(): Promise<void>;
}
