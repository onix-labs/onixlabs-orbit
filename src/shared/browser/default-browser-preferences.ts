import type { BrowserPreferences } from './browser-preferences';
import { PdfHandling } from './pdf-handling';

/**
 * The browser's preferences before the user changes any: PDFs open in the tab, as in other browsers.
 */
export const defaultBrowserPreferences: BrowserPreferences = { pdfs: PdfHandling.Open };
