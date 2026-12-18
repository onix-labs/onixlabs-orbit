import { readFile, stat } from 'node:fs/promises';
import type { DatabaseSync } from 'node:sqlite';

import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import type { ImportedVisit } from '../history/imported-visit';
import { isWebUrl } from '../is-web-url';
import { withDatabaseCopy } from './with-database-copy';

/** The most visits brought from one profile: the newest. */
export const mostVisits: number = 50_000;
/** The most bookmarks read from one file, and how deep its folders may go. */
const mostBookmarks: number = 100_000;
const deepestFolder: number = 40;
/** The largest bookmarks file read. */
const mostBookmarkBytes: number = 50 * 1024 * 1024;
const longestTitle: number = 1000;
const longestUrl: number = 8192;

/**
 * Chromium's roots, in order, and the folder each becomes: none for the bar and the other bookmarks,
 * whose contents go to the top (Orbit's bookmarks are one list), and its own folder for the phone's.
 */
const roots: ReadonlyArray<readonly [string, string | undefined]> = [
  ['bookmark_bar', undefined],
  ['other', undefined],
  ['synced', 'Mobile Bookmarks'],
];

/**
 * Reads a Chrome-family profile's `Bookmarks` file: what is on its bar, then its other bookmarks,
 * at the top, then its mobile bookmarks in a folder. Anything that isn't a web address, or is too long or too deep, is left out.
 * @param path The `Bookmarks` file.
 * @throws {Error} When it isn't a bookmarks file Orbit can read.
 */
export async function readChromiumBookmarks(path: string): Promise<ReadonlyArray<ImportedBookmark>> {
  if ((await stat(path)).size > mostBookmarkBytes) {
    throw new Error('The bookmarks file is too large.');
  }
  const file: unknown = JSON.parse(await readFile(path, 'utf8'));
  const rootNodes: unknown = field(file, 'roots');
  const budget: { count: number } = { count: 0 };
  return roots.flatMap(([key, title]: readonly [string, string | undefined]): Array<ImportedBookmark> => {
    const children: ReadonlyArray<ImportedBookmark> = nodesOf(field(field(rootNodes, key), 'children'), 0, budget);
    if (title === undefined || children.length === 0) {
      return [...children];
    }
    return [{ title, url: undefined, children }];
  });
}

/**
 * Reads a Chrome-family profile's `History` database (from a copy): the newest visits, each at the
 * time it was made.
 * @param path The `History` file.
 */
export async function readChromiumHistory(path: string): Promise<ReadonlyArray<ImportedVisit>> {
  return withDatabaseCopy(path, (database: DatabaseSync): ReadonlyArray<ImportedVisit> =>
    visitsOf(
      database
        .prepare(
          // Chromium counts microseconds from 1601; the arithmetic stays in SQLite, where it fits.
          'SELECT urls.url AS url, urls.title AS title, ' +
            '(visits.visit_time / 1000 - 11644473600000) AS visited_at ' +
            'FROM visits JOIN urls ON urls.id = visits.url ORDER BY visits.visit_time DESC LIMIT ?',
        )
        .all(mostVisits),
    ),
  );
}

/**
 * Turns rows of `url`, `title` and `visited_at` (ms since the epoch) into visits, leaving out
 * anything that isn't a web address at a sensible time.
 */
export function visitsOf(rows: ReadonlyArray<Record<string, unknown>>): ReadonlyArray<ImportedVisit> {
  return rows.flatMap((row: Record<string, unknown>): Array<ImportedVisit> => {
    const url: unknown = row['url'];
    const title: unknown = row['title'];
    const visitedAt: unknown = row['visited_at'];
    if (
      typeof url !== 'string' ||
      url.length > longestUrl ||
      !isWebUrl(url) ||
      typeof visitedAt !== 'number' ||
      !Number.isSafeInteger(visitedAt) ||
      visitedAt <= 0
    ) {
      return [];
    }
    return [{ url, title: typeof title === 'string' ? title.slice(0, longestTitle) : '', visitedAt }];
  });
}

function nodesOf(value: unknown, depth: number, budget: { count: number }): ReadonlyArray<ImportedBookmark> {
  if (!Array.isArray(value) || depth > deepestFolder) {
    return [];
  }
  const nodes: Array<ImportedBookmark> = [];
  for (const node of value) {
    if (budget.count >= mostBookmarks) {
      break;
    }
    const type: unknown = field(node, 'type');
    const name: unknown = field(node, 'name');
    const title: string = typeof name === 'string' ? name.slice(0, longestTitle) : '';
    if (type === 'folder') {
      const children: ReadonlyArray<ImportedBookmark> = nodesOf(field(node, 'children'), depth + 1, budget);
      if (children.length > 0) {
        nodes.push({ title, url: undefined, children });
      }
    } else if (type === 'url') {
      const url: unknown = field(node, 'url');
      if (typeof url === 'string' && url.length <= longestUrl && isWebUrl(url)) {
        budget.count++;
        nodes.push({ title: title === '' ? url : title, url, children: [] });
      }
    }
  }
  return nodes;
}

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? Reflect.get(value, key) : undefined;
}
