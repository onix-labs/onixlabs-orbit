import type { DatabaseSync } from 'node:sqlite';

import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import type { ImportedVisit } from '../history/imported-visit';
import { isWebUrl } from '../is-web-url';
import { mostVisits, visitsOf } from './read-chromium-profile';
import { withDatabaseCopy } from './with-database-copy';

/** What a Firefox profile's `places.sqlite` holds that Orbit imports. */
export interface FirefoxPlaces {
  readonly bookmarks: ReadonlyArray<ImportedBookmark>;
  readonly visits: ReadonlyArray<ImportedVisit>;
}

const mostBookmarks: number = 100_000;
const deepestFolder: number = 40;
const longestTitle: number = 1000;
const longestUrl: number = 8192;

/**
 * Firefox's roots, by their fixed ids, in order, and the folder each becomes: none for the toolbar,
 * the menu and the other bookmarks, whose contents go to the top (Orbit's bookmarks are one list),
 * and its own folder for the phone's. Tags are left out.
 */
const roots: ReadonlyArray<readonly [string, string | undefined]> = [
  ['toolbar_____', undefined],
  ['menu________', undefined],
  ['unfiled_____', undefined],
  ['mobile______', 'Mobile Bookmarks'],
];

interface BookmarkRow {
  readonly id: number;
  readonly parent: number;
  readonly type: number;
  readonly title: string;
  readonly url: string | undefined;
}

/**
 * Reads a Firefox profile's bookmarks (what is in its toolbar, menu and other bookmarks at the top,
 * its mobile bookmarks in a folder) and newest visits, from a copy of its `places.sqlite`.
 * @param path The `places.sqlite` file.
 */
export async function readFirefoxPlaces(path: string): Promise<FirefoxPlaces> {
  return withDatabaseCopy(path, (database: DatabaseSync): FirefoxPlaces => {
    const rows: ReadonlyArray<BookmarkRow> = bookmarkRowsOf(
      database
        .prepare(
          'SELECT b.id AS id, b.parent AS parent, b.type AS type, b.title AS title, p.url AS url ' +
            'FROM moz_bookmarks b LEFT JOIN moz_places p ON p.id = b.fk ORDER BY b.parent, b.position LIMIT ?',
        )
        .all(mostBookmarks * 2),
    );
    const guids: ReadonlyArray<Record<string, unknown>> = database
      .prepare('SELECT id, guid FROM moz_bookmarks WHERE guid IN (?, ?, ?, ?)')
      .all(...roots.map(([guid]: readonly [string, string | undefined]): string => guid));
    const children: Map<number, Array<BookmarkRow>> = new Map<number, Array<BookmarkRow>>();
    for (const row of rows) {
      const siblings: Array<BookmarkRow> = children.get(row.parent) ?? [];
      siblings.push(row);
      children.set(row.parent, siblings);
    }
    const budget: { count: number } = { count: 0 };
    const bookmarks: Array<ImportedBookmark> = [];
    for (const [guid, title] of roots) {
      const id: unknown = guids.find((row: Record<string, unknown>): boolean => row['guid'] === guid)?.['id'];
      const nodes: ReadonlyArray<ImportedBookmark> =
        typeof id === 'number' ? treeOf(id, children, 0, budget, new Set<number>()) : [];
      if (title === undefined) {
        bookmarks.push(...nodes);
      } else if (nodes.length > 0) {
        bookmarks.push({ title, url: undefined, children: nodes });
      }
    }
    const visits: ReadonlyArray<ImportedVisit> = visitsOf(
      database
        .prepare(
          'SELECT p.url AS url, p.title AS title, (v.visit_date / 1000) AS visited_at ' +
            'FROM moz_historyvisits v JOIN moz_places p ON p.id = v.place_id ORDER BY v.visit_date DESC LIMIT ?',
        )
        .all(mostVisits),
    );
    return { bookmarks, visits };
  });
}

function bookmarkRowsOf(rows: ReadonlyArray<Record<string, unknown>>): ReadonlyArray<BookmarkRow> {
  return rows.flatMap((row: Record<string, unknown>): Array<BookmarkRow> => {
    const { id, parent, type, title, url } = row;
    if (typeof id !== 'number' || typeof parent !== 'number' || typeof type !== 'number') {
      return [];
    }
    return [
      {
        id,
        parent,
        type,
        title: typeof title === 'string' ? title.slice(0, longestTitle) : '',
        url: typeof url === 'string' && url.length <= longestUrl && isWebUrl(url) ? url : undefined,
      },
    ];
  });
}

// Type 1 is a bookmark, type 2 a folder. A folder seen already (a loop in a hostile file) is skipped.
function treeOf(
  parent: number,
  children: ReadonlyMap<number, ReadonlyArray<BookmarkRow>>,
  depth: number,
  budget: { count: number },
  seen: Set<number>,
): ReadonlyArray<ImportedBookmark> {
  if (depth > deepestFolder || seen.has(parent)) {
    return [];
  }
  seen.add(parent);
  const nodes: Array<ImportedBookmark> = [];
  for (const row of children.get(parent) ?? []) {
    if (budget.count >= mostBookmarks) {
      break;
    }
    if (row.type === 2) {
      const inner: ReadonlyArray<ImportedBookmark> = treeOf(row.id, children, depth + 1, budget, seen);
      if (inner.length > 0) {
        nodes.push({ title: row.title, url: undefined, children: inner });
      }
    } else if (row.type === 1 && row.url !== undefined) {
      budget.count++;
      nodes.push({ title: row.title === '' ? row.url : row.title, url: row.url, children: [] });
    }
  }
  return nodes;
}
