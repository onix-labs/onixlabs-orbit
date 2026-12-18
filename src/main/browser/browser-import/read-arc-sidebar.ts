import { readFile, stat } from 'node:fs/promises';

import type { ImportedBookmark } from '../bookmarks/imported-bookmark';
import { isWebUrl } from '../is-web-url';

/** What Arc's sidebar holds that Orbit imports as bookmarks. */
export interface ArcSidebar {
  /** The favourites, then each space's pinned tabs and folders. */
  readonly bookmarks: ReadonlyArray<ImportedBookmark>;
  /** The tabs in the spaces' unpinned sections, which were left out. */
  readonly unpinnedTabs: number;
}

/** The largest sidebar file read. */
const mostSidebarBytes: number = 50 * 1024 * 1024;
const mostBookmarks: number = 100_000;
const deepestFolder: number = 40;
const longestTitle: number = 1000;
const longestUrl: number = 8192;
/** The name of Arc's first profile's folder, which its sidebar marks as `{ default: true }`. */
const defaultProfile: string = 'Default';

/** One sidebar item, as far as Orbit reads it. */
interface ArcItem {
  readonly id: string;
  readonly parentId: string | undefined;
  readonly childrenIds: ReadonlyArray<string> | undefined;
  readonly title: string | undefined;
  readonly data: unknown;
}

/** One space, as far as Orbit reads it. */
interface ArcSpace {
  readonly title: string;
  readonly profile: string;
  readonly pinned: string | undefined;
  readonly unpinned: string | undefined;
}

/**
 * Reads Arc's sidebar (`StorableSidebar.json`), where Arc keeps what other browsers call bookmarks,
 * for one of its profiles. The favourites come first; then each space's pinned tabs and folders, in
 * a folder named after the space when the profile has more than one. The unpinned tabs (Arc's
 * "today" tabs, which it clears by itself) are left out and only counted. Anything that isn't a web
 * address, or is too long or too deep, is left out.
 * @param path The sidebar file.
 * @param profileFolder The profile's folder name under Arc's `User Data`, such as `Default`.
 * @throws {Error} When it isn't a sidebar file Orbit can read.
 */
export async function readArcSidebar(path: string, profileFolder: string): Promise<ArcSidebar> {
  if ((await stat(path)).size > mostSidebarBytes) {
    throw new Error('The sidebar file is too large.');
  }
  return arcSidebarOf(JSON.parse(await readFile(path, 'utf8')), profileFolder);
}

/**
 * Turns the parsed sidebar file into bookmarks; see {@link readArcSidebar}.
 * @param file The parsed `StorableSidebar.json`.
 * @param profileFolder The profile's folder name under Arc's `User Data`.
 * @throws {Error} When it has no sidebar.
 */
export function arcSidebarOf(file: unknown, profileFolder: string): ArcSidebar {
  const containers: unknown = field(field(file, 'sidebar'), 'containers');
  if (!Array.isArray(containers)) {
    throw new Error('This isn’t an Arc sidebar file.');
  }
  // The container with the spaces in it; the other one holds global settings.
  const main: unknown = containers.find((container: unknown): boolean => Array.isArray(field(container, 'spaces')));
  const items: ReadonlyMap<string, ArcItem> = itemsOf(field(main, 'items'));
  const spaces: ReadonlyArray<ArcSpace> = spacesOf(field(main, 'spaces')).filter(
    (space: ArcSpace): boolean => space.profile === profileFolder,
  );
  const reader: TreeReader = new TreeReader(items);
  const bookmarks: Array<ImportedBookmark> = [];
  for (const favourites of favouritesOf(field(main, 'topAppsContainerIDs'), profileFolder)) {
    bookmarks.push(...reader.childrenOf(favourites, 0));
  }
  for (const space of spaces) {
    const pinned: ReadonlyArray<ImportedBookmark> =
      space.pinned === undefined ? [] : reader.childrenOf(space.pinned, 0);
    if (spaces.length === 1) {
      bookmarks.push(...pinned);
    } else if (pinned.length > 0) {
      bookmarks.push({ title: space.title, url: undefined, children: pinned });
    }
  }
  const unpinnedTabs: number = spaces.reduce(
    (total: number, space: ArcSpace): number =>
      total + (space.unpinned === undefined ? 0 : count(reader.childrenOf(space.unpinned, 0))),
    0,
  );
  return { bookmarks, unpinnedTabs };
}

/** Reads items into bookmarks, minding the budget and never reading an item twice (a loop). */
class TreeReader {
  private readonly seen: Set<string> = new Set<string>();
  /** Each item's children by their `parentID`, for items that don't list their `childrenIds`. */
  private readonly byParent: Map<string, Array<string>> = new Map<string, Array<string>>();
  private budget: number = 0;

  public constructor(private readonly items: ReadonlyMap<string, ArcItem>) {
    for (const item of items.values()) {
      if (item.parentId !== undefined) {
        const siblings: Array<string> = this.byParent.get(item.parentId) ?? [];
        siblings.push(item.id);
        this.byParent.set(item.parentId, siblings);
      }
    }
  }

  public childrenOf(id: string, depth: number): ReadonlyArray<ImportedBookmark> {
    if (depth > deepestFolder || this.seen.has(id)) {
      return [];
    }
    this.seen.add(id);
    const item: ArcItem | undefined = this.items.get(id);
    const childIds: ReadonlyArray<string> = item?.childrenIds ?? this.byParent.get(id) ?? [];
    const nodes: Array<ImportedBookmark> = [];
    for (const childId of childIds) {
      const child: ArcItem | undefined = this.items.get(childId);
      if (child === undefined || this.seen.has(childId) || this.budget >= mostBookmarks) {
        continue;
      }
      const tab: unknown = field(child.data, 'tab');
      if (tab !== undefined) {
        this.seen.add(childId);
        const bookmark: ImportedBookmark | undefined = bookmarkOf(child, tab);
        if (bookmark !== undefined) {
          this.budget++;
          nodes.push(bookmark);
        }
      } else if (field(child.data, 'list') !== undefined) {
        const children: ReadonlyArray<ImportedBookmark> = this.childrenOf(childId, depth + 1);
        if (children.length > 0) {
          nodes.push({ title: child.title ?? 'Folder', url: undefined, children });
        }
      } else {
        // Anything else that holds tabs (a split view, a container) gives up its tabs in its place.
        nodes.push(...this.childrenOf(childId, depth + 1));
      }
    }
    return nodes;
  }
}

function bookmarkOf(item: ArcItem, tab: unknown): ImportedBookmark | undefined {
  const url: unknown = field(tab, 'savedURL');
  if (typeof url !== 'string' || url.length > longestUrl || !isWebUrl(url)) {
    return undefined;
  }
  const saved: string | undefined = textOf(field(tab, 'savedTitle'));
  return { title: item.title ?? saved ?? new URL(url).host, url, children: [] };
}

// Arc writes its lists as `[id, object, id, object, …]`; the objects carry their own ids too, so
// the objects are what is read, and the strings between them are passed over.
function objectsOf(value: unknown): ReadonlyArray<unknown> {
  return Array.isArray(value)
    ? value.filter((entry: unknown): boolean => typeof entry === 'object' && entry !== null && !Array.isArray(entry))
    : [];
}

function itemsOf(value: unknown): ReadonlyMap<string, ArcItem> {
  const items: Map<string, ArcItem> = new Map<string, ArcItem>();
  for (const entry of objectsOf(value)) {
    const id: unknown = field(entry, 'id');
    if (typeof id !== 'string') {
      continue;
    }
    const childrenIds: unknown = field(entry, 'childrenIds');
    const parentId: unknown = field(entry, 'parentID');
    items.set(id, {
      id,
      parentId: typeof parentId === 'string' ? parentId : undefined,
      childrenIds: Array.isArray(childrenIds)
        ? childrenIds.filter((child: unknown): child is string => typeof child === 'string')
        : undefined,
      title: textOf(field(entry, 'title')),
      data: field(entry, 'data'),
    });
  }
  return items;
}

function spacesOf(value: unknown): ReadonlyArray<ArcSpace> {
  return objectsOf(value).map((entry: unknown, index: number): ArcSpace => {
    const ids: unknown = field(entry, 'containerIDs');
    return {
      title: textOf(field(entry, 'title')) ?? `Space ${String(index + 1)}`,
      profile: profileOf(field(entry, 'profile')),
      pinned: labelled(ids, 'pinned'),
      unpinned: labelled(ids, 'unpinned'),
    };
  });
}

// `topAppsContainerIDs` is `[profile, id, profile, id, …]`: each profile's favourites.
function favouritesOf(value: unknown, profileFolder: string): ReadonlyArray<string> {
  if (!Array.isArray(value)) {
    return [];
  }
  const found: Array<string> = [];
  for (let index: number = 0; index + 1 < value.length; index++) {
    const id: unknown = value[index + 1];
    if (typeof value[index] === 'object' && typeof id === 'string' && profileOf(value[index]) === profileFolder) {
      found.push(id);
    }
  }
  return found;
}

// `containerIDs` is `[label, id, label, id]`, such as `['pinned', …, 'unpinned', …]`.
function labelled(value: unknown, label: string): string | undefined {
  if (!Array.isArray(value)) {
    return undefined;
  }
  const at: number = value.indexOf(label);
  const id: unknown = at < 0 ? undefined : value[at + 1];
  return typeof id === 'string' ? id : undefined;
}

// A profile marker is `{ default: true }` for the first profile; another profile's names its folder
// (`directoryBasename`) somewhere inside. One Orbit can't place is taken as the first profile's.
function profileOf(marker: unknown): string {
  if (field(marker, 'default') === true) {
    return defaultProfile;
  }
  return directoryOf(marker, 0) ?? defaultProfile;
}

function directoryOf(value: unknown, depth: number): string | undefined {
  if (typeof value !== 'object' || value === null || depth > 5) {
    return undefined;
  }
  for (const [key, inner] of Object.entries(value)) {
    if (key === 'directoryBasename' && typeof inner === 'string') {
      return inner;
    }
    const found: string | undefined = directoryOf(inner, depth + 1);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

function count(nodes: ReadonlyArray<ImportedBookmark>): number {
  return nodes.reduce(
    (total: number, node: ImportedBookmark): number => total + (node.url === undefined ? count(node.children) : 1),
    0,
  );
}

function textOf(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value.slice(0, longestTitle) : undefined;
}

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? Reflect.get(value, key) : undefined;
}
