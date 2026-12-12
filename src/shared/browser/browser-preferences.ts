import type { PdfHandling } from './pdf-handling';
import type { ReaderStyle } from './reader-style';
import type { SearchShortcut } from './search-shortcut';

/**
 * The browser's own preferences that aren't about searching or the window's layout.
 */
export interface BrowserPreferences {
  /** What a PDF link does. */
  readonly pdfs: PdfHandling;
  /** Whether ads and trackers are blocked in the browser's windows. */
  readonly blockAds: boolean;
  /** Whether they are blocked in docked apps too (off at first: web apps break more easily). */
  readonly blockAdsInDockedApps: boolean;
  /** How long a tab goes unseen before it sleeps (its page put away until shown), or 0 for never. */
  readonly sleepTabsAfterMinutes: number;
  /** Short words that search one site from the address bar (`w cats`). */
  readonly searchShortcuts: ReadonlyArray<SearchShortcut>;
  /** Whether other sites' cookies (a picture's, script's or frame's from elsewhere) are held back. */
  readonly blockThirdPartyCookies: boolean;
  /** "Always use secure connections": plain `http:` pages are tried over `https:` first. */
  readonly httpsFirst: boolean;
  /** Whether the new tab page has offered to import from another browser (it offers once). */
  readonly importOffered: boolean;
  /** How reader view shows articles. */
  readonly reader: ReaderStyle;
  /** Whether Inspect (the developer tools) is offered for pages in a packaged Orbit. */
  readonly developerTools: boolean;
  /** The languages spell-check uses, or none for the system's. Ignored where the system's checker picks (macOS). */
  readonly spellCheckLanguages: ReadonlyArray<string>;
  /** The user's own keyboard shortcuts, by command (`''` for none); the menu's own where there is none. */
  readonly shortcuts: Readonly<Record<string, string>>;
  /** Whether the user was told that macOS asks too, the first time a page wanted the location. */
  readonly locationExplained: boolean;
}
