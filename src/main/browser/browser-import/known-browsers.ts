/** How a browser keeps its bookmarks and history. */
export enum BrowserFamily {
  /** Chrome, Edge, Brave, Arc, Vivaldi, Chromium: a `Bookmarks` JSON file and a `History` database. */
  Chromium = 'chromium',
  /** Firefox: one `places.sqlite` database. */
  Firefox = 'firefox',
  /** Safari: protected by macOS; Orbit explains how to export instead. */
  Safari = 'safari',
}

/** A browser Orbit knows where to look for. */
export interface KnownBrowser {
  readonly id: string;
  readonly name: string;
  readonly family: BrowserFamily;
  /** Where its profiles are, under the user's home folder (macOS). */
  readonly folder: string;
  /**
   * Arc's sidebar file, under the user's home folder, where it keeps its pinned tabs and favourites
   * (its `Bookmarks` file is mostly empty).
   */
  readonly sidebar?: string | undefined;
}

/** The browsers Orbit imports from, where macOS keeps them. */
export const knownBrowsers: ReadonlyArray<KnownBrowser> = [
  {
    id: 'chrome',
    name: 'Google Chrome',
    family: BrowserFamily.Chromium,
    folder: 'Library/Application Support/Google/Chrome',
  },
  {
    id: 'edge',
    name: 'Microsoft Edge',
    family: BrowserFamily.Chromium,
    folder: 'Library/Application Support/Microsoft Edge',
  },
  {
    id: 'brave',
    name: 'Brave',
    family: BrowserFamily.Chromium,
    folder: 'Library/Application Support/BraveSoftware/Brave-Browser',
  },
  {
    id: 'arc',
    name: 'Arc',
    family: BrowserFamily.Chromium,
    folder: 'Library/Application Support/Arc/User Data',
    sidebar: 'Library/Application Support/Arc/StorableSidebar.json',
  },
  { id: 'vivaldi', name: 'Vivaldi', family: BrowserFamily.Chromium, folder: 'Library/Application Support/Vivaldi' },
  { id: 'chromium', name: 'Chromium', family: BrowserFamily.Chromium, folder: 'Library/Application Support/Chromium' },
  {
    id: 'firefox',
    name: 'Firefox',
    family: BrowserFamily.Firefox,
    folder: 'Library/Application Support/Firefox/Profiles',
  },
  { id: 'safari', name: 'Safari', family: BrowserFamily.Safari, folder: 'Library/Safari' },
];
