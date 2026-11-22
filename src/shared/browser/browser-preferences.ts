import type { PdfHandling } from './pdf-handling';

/**
 * The browser's own preferences that aren't about searching or the window's layout.
 */
export interface BrowserPreferences {
  /** What a PDF link does. */
  readonly pdfs: PdfHandling;
}
