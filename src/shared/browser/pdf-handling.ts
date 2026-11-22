/**
 * What a PDF link does in the browser.
 */
export enum PdfHandling {
  /** Opens in the tab, in Chromium's PDF viewer (zoom, pages, print and download). */
  Open = 'open',
  /** Downloads, as any other file does. */
  Download = 'download',
}
