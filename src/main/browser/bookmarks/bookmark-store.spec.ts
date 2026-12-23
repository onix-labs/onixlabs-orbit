import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { BookmarkFolderId } from '@shared/browser/bookmark-folder-id';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { Bookmarks } from '@shared/browser/bookmarks';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { BookmarkStore } from './bookmark-store';

describe('BookmarkStore', (): void => {
  let database: InProcessDatabase;
  let store: BookmarkStore;
  let next: number;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    next = 1;
    store = new BookmarkStore(
      database,
      defaultProfileId,
      (): string => `b${String(next++)}`,
      (): number => 0,
    );
    await store.load();
  });

  function titles(node: BookmarkNode): ReadonlyArray<string> {
    return node.children.map((child: BookmarkNode): string => child.title);
  }

  it('starts with an empty list', (): void => {
    expect(store.bookmarks.root).toMatchObject({ id: BookmarkFolderId.Root, children: [] });
  });

  it('bookmarks a page at the top of the list by default, in order', async (): Promise<void> => {
    await store.add({ title: 'Orbit', url: 'https://orbit.example/' });
    const tree: Bookmarks = await store.add({ title: '', url: 'https://second.example/' });
    expect(titles(tree.root)).toEqual(['Orbit', 'https://second.example/']);
  });

  it('files bookmarks in folders and keeps them across a restart', async (): Promise<void> => {
    await store.addFolder({ parentId: BookmarkFolderId.Root, title: 'Work' });
    await store.add({ parentId: 'b1', title: 'Mail', url: 'https://mail.example/' });
    const reloaded: Bookmarks = await new BookmarkStore(database, defaultProfileId).load();
    expect(reloaded.root.children[0]).toMatchObject({ title: 'Work', children: [{ title: 'Mail' }] });
  });

  it('moves a bookmark to another place', async (): Promise<void> => {
    await store.add({ title: 'A', url: 'https://a.example/' });
    await store.add({ title: 'B', url: 'https://b.example/' });
    await store.add({ title: 'C', url: 'https://c.example/' });
    const tree: Bookmarks = await store.move({ id: 'b3', parentId: BookmarkFolderId.Root, index: 0 });
    expect(titles(tree.root)).toEqual(['C', 'A', 'B']);
  });

  it('refuses to move a folder into itself', async (): Promise<void> => {
    await store.addFolder({ parentId: BookmarkFolderId.Root, title: 'Outer' });
    await store.addFolder({ parentId: 'b1', title: 'Inner' });
    await expect(store.move({ id: 'b1', parentId: 'b2', index: 0 })).rejects.toThrow('into itself');
  });

  it('removes a folder and everything in it', async (): Promise<void> => {
    await store.addFolder({ parentId: BookmarkFolderId.Root, title: 'Work' });
    await store.add({ parentId: 'b1', title: 'Mail', url: 'https://mail.example/' });
    const tree: Bookmarks = await store.remove('b1');
    expect(tree.root.children).toEqual([]);
    expect(await database.query('SELECT COUNT(*) AS count FROM bookmarks', [])).toEqual([{ count: 1 }]);
  });

  it('never renames, moves or removes the root', async (): Promise<void> => {
    await store.addFolder({ parentId: BookmarkFolderId.Root, title: 'Work' });
    await expect(store.remove(BookmarkFolderId.Root)).rejects.toThrow();
    await expect(store.update({ id: BookmarkFolderId.Root, title: 'Mine' })).rejects.toThrow();
    await expect(store.move({ id: BookmarkFolderId.Root, parentId: 'b1', index: 0 })).rejects.toThrow();
  });

  it('renames a bookmark and changes its address', async (): Promise<void> => {
    await store.add({ title: 'A', url: 'https://a.example/' });
    const tree: Bookmarks = await store.update({ id: 'b1', title: 'Renamed', url: 'https://renamed.example/' });
    expect(tree.root.children[0]).toMatchObject({ title: 'Renamed', url: 'https://renamed.example/' });
  });

  it('imports into a folder of its own at the end of the list', async (): Promise<void> => {
    const count: number = await store.import('Imported', [
      { title: 'News', url: 'https://news.example/', children: [] },
      { title: 'Tools', url: undefined, children: [{ title: 'Git', url: 'https://git.example/', children: [] }] },
    ]);
    expect(count).toBe(2);
    expect(store.bookmarks.root.children[0]).toMatchObject({
      title: 'Imported',
      children: [{ title: 'News' }, { title: 'Tools', children: [{ title: 'Git' }] }],
    });
  });
});
