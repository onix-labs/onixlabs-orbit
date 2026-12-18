import { access, readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';

import { BrowserFamily, type KnownBrowser, knownBrowsers } from './known-browsers';

/** A profile found on disk. Its path is Orbit's own finding, never something a window sent. */
export interface FoundProfile {
  readonly id: string;
  readonly browser: KnownBrowser;
  readonly name: string;
  /** The profile's folder. */
  readonly path: string;
  readonly canImport: boolean;
  readonly note?: string | undefined;
}

/** The largest `Local State` file read for profile names. */
const mostLocalStateBytes: number = 5 * 1024 * 1024;

const safariNote: string =
  'macOS protects Safari’s files. In Safari, choose File › Export › Bookmarks, then use Import Bookmarks ' +
  'here; Safari’s passwords export from Passwords › File › Export All Passwords, for Import in Passwords.';

/**
 * Finds the other browsers' profiles in the user's home folder: Chrome-family browsers' (named as
 * they name them, Arc's with its sidebar), Firefox's, and Safari's (which can't be read, so it comes with a way round).
 * Only reads; a profile is listed when it has bookmarks or history to import.
 * @param home The user's home folder.
 * @param browsers The browsers to look for.
 */
export async function findBrowserProfiles(
  home: string,
  browsers: ReadonlyArray<KnownBrowser> = knownBrowsers,
): Promise<ReadonlyArray<FoundProfile>> {
  const found: Array<FoundProfile> = [];
  for (const browser of browsers) {
    const folder: string = join(home, browser.folder);
    switch (browser.family) {
      case BrowserFamily.Chromium:
        found.push(
          ...(await chromiumProfiles(
            browser,
            folder,
            browser.sidebar === undefined ? undefined : join(home, browser.sidebar),
          )),
        );
        break;
      case BrowserFamily.Firefox:
        found.push(...(await firefoxProfiles(browser, folder)));
        break;
      case BrowserFamily.Safari:
        if (await exists(folder)) {
          found.push({ id: browser.id, browser, name: 'Safari', path: folder, canImport: false, note: safariNote });
        }
        break;
    }
  }
  return found;
}

// A profile is listed when it has bookmarks or history; Arc's, also when it has a sidebar.
async function chromiumProfiles(
  browser: KnownBrowser,
  folder: string,
  sidebar: string | undefined,
): Promise<ReadonlyArray<FoundProfile>> {
  const hasSidebar: boolean = sidebar !== undefined && (await exists(sidebar));
  const names: Map<string, string> = await chromiumProfileNames(folder);
  const folders: ReadonlyArray<string> = (await subfolders(folder)).filter(
    (name: string): boolean => name === 'Default' || /^Profile \d+$/.test(name) || names.has(name),
  );
  const found: Array<FoundProfile> = [];
  for (const name of folders) {
    const path: string = join(folder, name);
    if (hasSidebar || (await exists(join(path, 'Bookmarks'))) || (await exists(join(path, 'History')))) {
      found.push({
        id: `${browser.id}/${name}`,
        browser,
        name: names.get(name) ?? name,
        path,
        canImport: true,
      });
    }
  }
  return found;
}

// The names the browser shows for its profiles ("Person 1", "Work"), from its `Local State`.
async function chromiumProfileNames(folder: string): Promise<Map<string, string>> {
  const names: Map<string, string> = new Map<string, string>();
  try {
    const path: string = join(folder, 'Local State');
    if ((await stat(path)).size > mostLocalStateBytes) {
      return names;
    }
    const state: unknown = JSON.parse(await readFile(path, 'utf8'));
    const cache: unknown = field(field(state, 'profile'), 'info_cache');
    if (typeof cache === 'object' && cache !== null) {
      for (const [key, value] of Object.entries(cache)) {
        const name: unknown = field(value, 'name');
        if (isSafeFolderName(key) && typeof name === 'string') {
          names.set(key, name.slice(0, 200));
        }
      }
    }
  } catch {
    // No names: the folders' own names are used.
  }
  return names;
}

async function firefoxProfiles(browser: KnownBrowser, folder: string): Promise<ReadonlyArray<FoundProfile>> {
  const found: Array<FoundProfile> = [];
  for (const name of await subfolders(folder)) {
    const path: string = join(folder, name);
    if (await exists(join(path, 'places.sqlite'))) {
      // Firefox's folders are a random prefix and the profile's name: `x1y2z3.default-release`.
      const dot: number = name.indexOf('.');
      found.push({
        id: `${browser.id}/${name}`,
        browser,
        name: dot < 0 ? name : name.slice(dot + 1),
        path,
        canImport: true,
      });
    }
  }
  return found;
}

async function subfolders(folder: string): Promise<ReadonlyArray<string>> {
  try {
    const entries: ReadonlyArray<{ readonly name: string; isDirectory(): boolean }> = await readdir(folder, {
      withFileTypes: true,
    });
    return entries
      .filter((entry: { readonly name: string; isDirectory(): boolean }): boolean => entry.isDirectory())
      .map((entry: { readonly name: string }): string => entry.name)
      .filter(isSafeFolderName)
      .sort();
  } catch {
    return [];
  }
}

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? Reflect.get(value, key) : undefined;
}

function isSafeFolderName(name: string): boolean {
  return name !== '.' && name !== '..' && /^[\w .-]{1,200}$/.test(name);
}

async function exists(path: string): Promise<boolean> {
  try {
    await access(path);
    return true;
  } catch (error: unknown) {
    // Protected by macOS (Safari's folder): there, but not readable.
    return error instanceof Error && 'code' in error && error.code === 'EPERM';
  }
}
