import { basename, join } from 'node:path';

import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type {
  OtherBrowserImportRequest,
  OtherBrowserImportResult,
  OtherBrowserProfile,
} from '@shared/browser/other-browser-profile';

import type { AppLogger } from '../../logging/app-logger';
import type { BookmarkStore } from '../bookmarks/bookmark-store';
import { flattenBookmarks } from '../bookmarks/flatten-bookmarks';
import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import type { HistoryStore } from '../history/history-store';
import type { ImportedVisit } from '../history/imported-visit';
import { type FoundProfile, findBrowserProfiles } from './find-browser-profiles';
import { BrowserFamily, type KnownBrowser, knownBrowsers } from './known-browsers';
import { type ArcSidebar, readArcSidebar } from './read-arc-sidebar';
import { readChromiumBookmarks, readChromiumHistory } from './read-chromium-profile';
import { type FirefoxPlaces, readFirefoxPlaces } from './read-firefox-profile';

const unreadable: string = 'Orbit couldn’t read some of that browser’s files; they may be damaged.';

/** What was read of one part of a profile. */
interface Read<T> {
  readonly items: ReadonlyArray<T>;
  readonly isDamaged: boolean;
}

const nothing: Read<never> = { items: [], isDamaged: false };

/**
 * Imports bookmarks and history from another browser on this computer: Chrome, Edge, Brave, Arc,
 * Vivaldi, Chromium or Firefox. The other browser's files are only read (its databases from a copy),
 * and a profile is named by the id Orbit gave it, never by a path from the window. Bookmarks go into
 * an "Imported from …" folder at the end of the list, with the other browser's bar and other
 * bookmarks at its top rather than as folders, leaving out addresses Orbit has already; visits
 * already in Orbit's history aren't added twice. Arc's bookmarks are its sidebar's favourites and
 * pinned tabs, with anything in its `Bookmarks` file after them.
 */
export class OtherBrowserImporter {
  public constructor(
    private readonly bookmarks: BookmarkStore,
    private readonly history: HistoryStore,
    private readonly home: string,
    private readonly logger: AppLogger,
    private readonly browsers: ReadonlyArray<KnownBrowser> = knownBrowsers,
  ) {}

  public async profiles(): Promise<ReadonlyArray<OtherBrowserProfile>> {
    return (await findBrowserProfiles(this.home, this.browsers)).map((found: FoundProfile): OtherBrowserProfile => ({
      id: found.id,
      browser: found.browser.name,
      profile: found.name,
      canImport: found.canImport,
      note: found.note,
    }));
  }

  public async import(request: OtherBrowserImportRequest): Promise<OtherBrowserImportResult> {
    const profile: FoundProfile | undefined = (await findBrowserProfiles(this.home, this.browsers)).find(
      (found: FoundProfile): boolean => found.id === request.id,
    );
    if (profile?.canImport !== true) {
      return {
        bookmarks: 0,
        skippedBookmarks: 0,
        visits: 0,
        problem: profile?.note ?? 'That profile isn’t there any more.',
      };
    }
    let bookmarks: Read<ImportedBookmark> = nothing;
    let visits: Read<ImportedVisit> = nothing;
    let note: string | undefined = undefined;
    if (profile.browser.family === BrowserFamily.Firefox) {
      const places: Read<FirefoxPlaces> = await this.read(
        async (path: string): Promise<ReadonlyArray<FirefoxPlaces>> => [await readFirefoxPlaces(path)],
        join(profile.path, 'places.sqlite'),
      );
      const [read] = places.items;
      bookmarks = { items: request.bookmarks ? (read?.bookmarks ?? []) : [], isDamaged: places.isDamaged };
      visits = { items: request.history ? (read?.visits ?? []) : [], isDamaged: places.isDamaged };
    } else {
      bookmarks = request.bookmarks ? await this.read(readChromiumBookmarks, join(profile.path, 'Bookmarks')) : nothing;
      if (request.bookmarks && profile.browser.sidebar !== undefined) {
        const sidebar: Read<ArcSidebar> = await this.read(
          async (path: string): Promise<ReadonlyArray<ArcSidebar>> => [
            await readArcSidebar(path, basename(profile.path)),
          ],
          join(this.home, profile.browser.sidebar),
        );
        const [read] = sidebar.items;
        const pinned: ReadonlyArray<ImportedBookmark> = read?.bookmarks ?? [];
        // The `Bookmarks` file's entries follow the sidebar's, without addresses the sidebar has.
        bookmarks = {
          items: [...pinned, ...withoutKept(bookmarks.items, new Set<string>(urlsOf(pinned)))],
          isDamaged: bookmarks.isDamaged || sidebar.isDamaged,
        };
        if (read !== undefined && read.unpinnedTabs > 0) {
          note = `${String(read.unpinnedTabs)} unpinned ${read.unpinnedTabs === 1 ? 'tab was' : 'tabs were'} left out, as Arc clears them by itself.`;
        }
      }
      visits = request.history ? await this.read(readChromiumHistory, join(profile.path, 'History')) : nothing;
    }
    const problem: string | undefined = bookmarks.isDamaged || visits.isDamaged ? unreadable : undefined;
    const kept: ReadonlySet<string> = new Set<string>(
      flattenBookmarks(this.bookmarks.bookmarks).flatMap((node: BookmarkNode): Array<string> =>
        node.url === undefined ? [] : [node.url],
      ),
    );
    const fresh: ReadonlyArray<ImportedBookmark> = withoutKept(bookmarks.items, kept);
    const added: number =
      fresh.length === 0 ? 0 : await this.bookmarks.import(`Imported from ${profile.browser.name}`, fresh);
    const visited: number = visits.items.length === 0 ? 0 : await this.history.importVisits(visits.items);
    this.logger.info(
      'browser',
      `Imported ${String(added)} bookmarks and ${String(visited)} visits from ${profile.browser.name}.`,
    );
    return { bookmarks: added, skippedBookmarks: count(bookmarks.items) - added, visits: visited, problem, note };
  }

  // One part failing (a missing or damaged file) leaves the others to import. A missing file is
  // nothing to import; any other failure is a damaged one.
  private async read<T>(read: (path: string) => Promise<ReadonlyArray<T>>, path: string): Promise<Read<T>> {
    try {
      return { items: await read(path), isDamaged: false };
    } catch (error: unknown) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
        return nothing;
      }
      this.logger.warn('browser', `Could not read ${path}.`, error);
      return { items: [], isDamaged: true };
    }
  }
}

function withoutKept(
  nodes: ReadonlyArray<ImportedBookmark>,
  kept: ReadonlySet<string>,
): ReadonlyArray<ImportedBookmark> {
  return nodes.flatMap((node: ImportedBookmark): Array<ImportedBookmark> => {
    if (node.url === undefined) {
      const children: ReadonlyArray<ImportedBookmark> = withoutKept(node.children, kept);
      return children.length === 0 ? [] : [{ ...node, children }];
    }
    return kept.has(node.url) ? [] : [node];
  });
}

function urlsOf(nodes: ReadonlyArray<ImportedBookmark>): ReadonlyArray<string> {
  return nodes.flatMap((node: ImportedBookmark): ReadonlyArray<string> =>
    node.url === undefined ? urlsOf(node.children) : [node.url],
  );
}

function count(nodes: ReadonlyArray<ImportedBookmark>): number {
  return nodes.reduce(
    (total: number, node: ImportedBookmark): number => total + (node.url === undefined ? count(node.children) : 1),
    0,
  );
}
