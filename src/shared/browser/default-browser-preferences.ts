import type { BrowserPreferences } from './browser-preferences';
import { defaultSearchShortcuts } from './default-search-shortcuts';
import { PdfHandling } from './pdf-handling';
import { ReaderFont, ReaderTheme } from './reader-style';

/**
 * The browser's preferences before the user changes any: PDFs open in the tab, as in other browsers,
 * and ads and trackers are blocked in the browser but not in docked apps.
 */
export const defaultBrowserPreferences: BrowserPreferences = {
  pdfs: PdfHandling.Open,
  blockAds: true,
  blockAdsInDockedApps: false,
  sleepTabsAfterMinutes: 60,
  searchShortcuts: defaultSearchShortcuts,
  blockThirdPartyCookies: false,
  httpsFirst: false,
  importOffered: false,
  developerTools: false,
  spellCheckLanguages: [],
  locationExplained: false,
  shortcuts: {},
  reader: { font: ReaderFont.Serif, size: 3, theme: ReaderTheme.Auto },
};
