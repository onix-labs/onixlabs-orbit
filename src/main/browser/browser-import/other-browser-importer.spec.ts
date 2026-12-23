import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { HistoryEntry } from '@shared/browser/history-entry';
import type { OtherBrowserImportResult, OtherBrowserProfile } from '@shared/browser/other-browser-profile';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { HistoryStore } from '../history/history-store';
import { browserMigrations } from '../storage/browser-migrations';
import { OtherBrowserImporter } from './other-browser-importer';

const fixtures: string = join(__dirname, 'fixtures');
const chromeFolder: string = 'Library/Application Support/Google/Chrome';
const firefoxFolder: string = 'Library/Application Support/Firefox/Profiles/ab12cd34.default-release';

async function databaseFrom(sqlFile: string, path: string): Promise<void> {
  const database: DatabaseSync = new DatabaseSync(path);
  database.exec(await readFile(join(fixtures, sqlFile), 'utf8'));
  database.close();
}

async function fingerprint(path: string): Promise<string> {
  return createHash('sha256')
    .update(await readFile(path))
    .digest('hex');
}

function titles(nodes: ReadonlyArray<BookmarkNode>): ReadonlyArray<string> {
  return nodes.map((node: BookmarkNode): string => node.title);
}

describe('OtherBrowserImporter', (): void => {
  let home: string;
  let bookmarks: BookmarkStore;
  let history: HistoryStore;
  let importer: OtherBrowserImporter;

  beforeEach(async (): Promise<void> => {
    home = await mkdtemp(join(tmpdir(), 'orbit-home-'));
    const chrome: string = join(home, chromeFolder);
    await mkdir(join(chrome, 'Default'), { recursive: true });
    await writeFile(
      join(chrome, 'Local State'),
      JSON.stringify({ profile: { info_cache: { Default: { name: 'Ada' }, '../escape': { name: 'Nope' } } } }),
    );
    await copyFile(join(fixtures, 'chrome-bookmarks.json'), join(chrome, 'Default', 'Bookmarks'));
    await databaseFrom('chrome-history.sql', join(chrome, 'Default', 'History'));
    await mkdir(join(home, firefoxFolder), { recursive: true });
    await databaseFrom('firefox-places.sql', join(home, firefoxFolder, 'places.sqlite'));
    await mkdir(join(home, 'Library/Safari'), { recursive: true });

    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    bookmarks = new BookmarkStore(database, defaultProfileId);
    await bookmarks.load();
    history = new HistoryStore(database, defaultProfileId);
    importer = new OtherBrowserImporter(bookmarks, history, home, createSilentLogger());
  });

  afterEach(async (): Promise<void> => {
    await rm(home, { recursive: true, force: true });
  });

  async function urls(): Promise<ReadonlyArray<string>> {
    return (await history.search({ text: '', limit: 100 })).map((entry: HistoryEntry): string => entry.url);
  }

  it('finds the browsers’ profiles by the names they give them, Safari with a way round', async (): Promise<void> => {
    const profiles: ReadonlyArray<OtherBrowserProfile> = await importer.profiles();
    expect(profiles.map((profile: OtherBrowserProfile): string => `${profile.id}:${profile.profile}`)).toEqual([
      'chrome/Default:Ada',
      'firefox/ab12cd34.default-release:default-release',
      'safari:Safari',
    ]);
    expect(profiles[2]?.canImport).toBe(false);
    expect(profiles[2]?.note).toContain('Export');
  });

  it('imports Chrome’s bookmarks and history, web addresses only, and only once', async (): Promise<void> => {
    const result: OtherBrowserImportResult = await importer.import({
      id: 'chrome/Default',
      bookmarks: true,
      history: true,
    });
    expect(result).toEqual({ bookmarks: 3, skippedBookmarks: 0, visits: 3, problem: undefined });
    const folder: BookmarkNode | undefined = bookmarks.bookmarks.root.children.at(-1);
    expect(folder?.title).toBe('Imported from Google Chrome');
    // The bar's bookmarks, then the other bookmarks, with no folder for either.
    expect(titles(folder?.children ?? [])).toEqual(['News', 'Work', 'https://untitled.example/']);
    expect(titles(folder?.children[1]?.children ?? [])).toEqual(['Tracker']);
    expect([...(await urls())].sort()).toEqual([
      'https://news.example/',
      'https://news.example/',
      'https://shop.example/basket',
    ]);
    const visits: ReadonlyArray<HistoryEntry> = await history.search({ text: 'basket', limit: 1 });
    expect(visits[0]?.visitedAt).toBe(Date.UTC(2026, 0, 1));

    const again: OtherBrowserImportResult = await importer.import({
      id: 'chrome/Default',
      bookmarks: true,
      history: true,
    });
    expect(again).toMatchObject({ bookmarks: 0, skippedBookmarks: 3, visits: 0 });
  });

  it('imports Firefox’s bookmarks and history, leaving out queries, tags and files', async (): Promise<void> => {
    const result: OtherBrowserImportResult = await importer.import({
      id: 'firefox/ab12cd34.default-release',
      bookmarks: true,
      history: true,
    });
    expect(result).toMatchObject({ bookmarks: 2, visits: 2 });
    const folder: BookmarkNode | undefined = bookmarks.bookmarks.root.children.at(-1);
    expect(folder?.title).toBe('Imported from Firefox');
    // The toolbar's bookmarks, then the menu's, with no folder for either.
    expect(titles(folder?.children ?? [])).toEqual(['Mozilla', 'Reading']);
    expect(titles(folder?.children[1]?.children ?? [])).toEqual(['The guide']);
    expect([...(await urls())].sort()).toEqual(['https://docs.example/guide', 'https://mozilla.example/']);
  });

  it('imports Arc’s sidebar, then its bookmarks file without the sidebar’s addresses, and its history', async (): Promise<void> => {
    const arc: string = join(home, 'Library/Application Support/Arc');
    await mkdir(join(arc, 'User Data', 'Default'), { recursive: true });
    await copyFile(join(fixtures, 'arc-sidebar-one-space.json'), join(arc, 'StorableSidebar.json'));
    await databaseFrom('chrome-history.sql', join(arc, 'User Data', 'Default', 'History'));
    await writeFile(
      join(arc, 'User Data', 'Default', 'Bookmarks'),
      JSON.stringify({
        roots: {
          bookmark_bar: {
            children: [
              { type: 'url', name: 'Mail', url: 'https://mail.example/' },
              { type: 'url', name: 'Only here', url: 'https://only-here.example/' },
            ],
          },
        },
      }),
    );
    expect((await importer.profiles()).map((profile: OtherBrowserProfile): string => profile.id)).toContain(
      'arc/Default',
    );

    const result: OtherBrowserImportResult = await importer.import({
      id: 'arc/Default',
      bookmarks: true,
      history: true,
    });

    expect(result).toEqual({
      bookmarks: 6,
      skippedBookmarks: 0,
      visits: 3,
      problem: undefined,
      note: '1 unpinned tab was left out, as Arc clears them by itself.',
    });
    const folder: BookmarkNode | undefined = bookmarks.bookmarks.root.children.at(-1);
    expect(folder?.title).toBe('Imported from Arc');
    expect(titles(folder?.children ?? [])).toEqual([
      'Inbox (3)',
      'Team wiki',
      'Reading',
      'untitled.example',
      'Only here',
    ]);
    expect(titles(folder?.children[2]?.children ?? [])).toEqual(['A story', 'Deep']);

    const again: OtherBrowserImportResult = await importer.import({
      id: 'arc/Default',
      bookmarks: true,
      history: false,
    });
    expect(again).toMatchObject({ bookmarks: 0, skippedBookmarks: 6 });
  });

  it('imports Arc’s history even without a sidebar', async (): Promise<void> => {
    const profile: string = join(home, 'Library/Application Support/Arc/User Data/Default');
    await mkdir(profile, { recursive: true });
    await databaseFrom('chrome-history.sql', join(profile, 'History'));
    const result: OtherBrowserImportResult = await importer.import({
      id: 'arc/Default',
      bookmarks: true,
      history: true,
    });
    expect(result).toEqual({ bookmarks: 0, skippedBookmarks: 0, visits: 3, problem: undefined, note: undefined });
  });

  it('imports only what was asked for', async (): Promise<void> => {
    await importer.import({ id: 'chrome/Default', bookmarks: false, history: true });
    expect(bookmarks.bookmarks.root.children).toEqual([]);
    expect(await urls()).toHaveLength(3);
  });

  it('never changes the other browser’s files', async (): Promise<void> => {
    const files: ReadonlyArray<string> = [
      join(home, chromeFolder, 'Default', 'Bookmarks'),
      join(home, chromeFolder, 'Default', 'History'),
      join(home, firefoxFolder, 'places.sqlite'),
    ];
    const before: ReadonlyArray<string> = await Promise.all(files.map(fingerprint));
    await importer.import({ id: 'chrome/Default', bookmarks: true, history: true });
    await importer.import({ id: 'firefox/ab12cd34.default-release', bookmarks: true, history: true });
    expect(await Promise.all(files.map(fingerprint))).toEqual(before);
  });

  it('says a damaged database couldn’t be read, and still imports the rest', async (): Promise<void> => {
    await writeFile(join(home, chromeFolder, 'Default', 'History'), Buffer.from('not a database at all '.repeat(200)));
    const result: OtherBrowserImportResult = await importer.import({
      id: 'chrome/Default',
      bookmarks: true,
      history: true,
    });
    expect(result.bookmarks).toBe(3);
    expect(result.visits).toBe(0);
    expect(result.problem).toContain('damaged');
  });

  it('survives hostile files: a deep bookmarks file, a folder loop, a database missing its tables', async (): Promise<void> => {
    let deep: unknown = { type: 'url', name: 'Bottom', url: 'https://deep.example/' };
    for (let level: number = 0; level < 500; level++) {
      deep = { type: 'folder', name: `Level ${String(level)}`, children: [deep] };
    }
    await writeFile(
      join(home, chromeFolder, 'Default', 'Bookmarks'),
      JSON.stringify({
        roots: { bookmark_bar: { children: [deep, { type: 'url', name: 'Top', url: 'https://top.example/' }] } },
      }),
    );
    const chrome: OtherBrowserImportResult = await importer.import({
      id: 'chrome/Default',
      bookmarks: true,
      history: false,
    });
    expect(chrome).toMatchObject({ bookmarks: 1, problem: undefined });

    const places: DatabaseSync = new DatabaseSync(join(home, firefoxFolder, 'places.sqlite'));
    // Two folders inside each other, with the menu's Reading folder moved into them.
    places.exec(
      "INSERT INTO moz_bookmarks (id, type, parent, position, title, guid) VALUES (20, 2, 21, 0, 'A', 'loop-a______'), (21, 2, 20, 0, 'B', 'loop-b______')",
    );
    places.exec('UPDATE moz_bookmarks SET parent = 20 WHERE id = 11');
    places.close();
    const looped: OtherBrowserImportResult = await importer.import({
      id: 'firefox/ab12cd34.default-release',
      bookmarks: true,
      history: false,
    });
    expect(looped).toMatchObject({ bookmarks: 1, problem: undefined });

    const empty: DatabaseSync = new DatabaseSync(join(home, firefoxFolder, 'places.sqlite'));
    empty.exec('DROP TABLE moz_bookmarks');
    empty.close();
    expect(
      (await importer.import({ id: 'firefox/ab12cd34.default-release', bookmarks: true, history: true })).problem,
    ).toContain('damaged');
  });

  it('refuses a profile it didn’t find, and Safari', async (): Promise<void> => {
    expect((await importer.import({ id: 'chrome/../../etc', bookmarks: true, history: true })).problem).toBe(
      'That profile isn’t there any more.',
    );
    expect((await importer.import({ id: 'safari', bookmarks: true, history: true })).problem).toContain('Export');
  });
});
