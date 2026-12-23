import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { BookmarkKind } from '@shared/browser/bookmark-kind';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import { describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import type { Migration } from '../../storage/migration';
import { Migrator } from '../../storage/migrator';
import type { SqliteRow } from '../../storage/sqlite-row';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { browserMigrations } from './browser-migrations';

const flatBookmarks: number = 116;

/** Inserts one bookmark row, as Orbit stored them before the bookmarks became one list. */
function row(id: string, parentId: string, position: number, url?: string): string {
  const kind: BookmarkKind = url === undefined ? BookmarkKind.Folder : BookmarkKind.Bookmark;
  return (
    'INSERT INTO bookmarks (id, parent_id, kind, title, url, position, created_at) VALUES ' +
    `('${id}', '${parentId}', '${kind}', '${id.toUpperCase()}', ${url === undefined ? 'NULL' : `'${url}'`}, ${String(position)}, 0)`
  );
}

function outline(node: BookmarkNode): ReadonlyArray<unknown> {
  return node.children.map((child: BookmarkNode): unknown =>
    child.kind === BookmarkKind.Folder ? { [child.title]: outline(child) } : child.title,
  );
}

describe('browserMigrations', (): void => {
  it('moves the bookmarks bar, then the other bookmarks, under one root, losing nothing', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    const before: ReadonlyArray<Migration> = browserMigrations.filter(
      (migration: Migration): boolean => migration.version < flatBookmarks,
    );
    await new Migrator(database, before).migrate();
    // Positions with gaps and out of insertion order, as moves and removals leave them.
    await database.transaction(
      [
        row('news', 'bar', 4, 'https://news.example/'),
        row('work', 'bar', 1),
        row('mail', 'work', 0, 'https://mail.example/'),
        row('inner', 'work', 1),
        row('deep', 'inner', 0, 'https://deep.example/'),
        row('shop', 'other', 7, 'https://shop.example/'),
        row('later', 'other', 2),
        row('read', 'later', 0, 'https://read.example/'),
      ].map((sql: string): { sql: string; parameters: [] } => ({ sql, parameters: [] })),
    );

    await new Migrator(database, browserMigrations).migrate();

    const store: BookmarkStore = new BookmarkStore(database, defaultProfileId);
    const tree: BookmarkNode = (await store.load()).root;
    expect(tree).toMatchObject({ id: 'root', kind: BookmarkKind.Folder });
    expect(outline(tree)).toEqual([{ WORK: ['MAIL', { INNER: ['DEEP'] }] }, 'NEWS', { LATER: ['READ'] }, 'SHOP']);
    const rows: ReadonlyArray<SqliteRow> = await database.query(
      "SELECT id, position FROM bookmarks WHERE parent_id = 'root' ORDER BY position",
      [],
    );
    expect(rows.map((found: SqliteRow): unknown => [found['id'], found['position']])).toEqual([
      ['work', 0],
      ['news', 1],
      ['later', 2],
      ['shop', 3],
    ]);
    expect(await database.query("SELECT id FROM bookmarks WHERE id IN ('bar', 'other')", [])).toEqual([]);
    expect(await database.query("SELECT name FROM sqlite_master WHERE name = 'bookmarks_to_root'", [])).toEqual([]);
  });

  it('starts a new database with an empty root', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const rows: ReadonlyArray<SqliteRow> = await database.query('SELECT id, parent_id FROM bookmarks', []);
    expect(rows).toEqual([{ id: 'root', parent_id: null }]);
  });

  it('gives everything kept so far to the first profile, losing nothing', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(
      database,
      browserMigrations.filter((migration: Migration): boolean => migration.version < 117),
    ).migrate();
    await database.transaction(
      [
        "INSERT INTO history_visits (url, title, visited_at) VALUES ('https://a.example/', 'A', 5)",
        "INSERT INTO site_permissions (origin, permission, decision) VALUES ('https://a.example', 'camera', 'allow')",
        "INSERT INTO site_zoom (host, factor) VALUES ('a.example', 1.5)",
        "INSERT INTO site_icons (host, icon_url, source_url, updated_at) VALUES ('a.example', 'data:,', 'https://a.example/i', 1)",
        "INSERT INTO browser_app_link_answers (origin, scheme) VALUES ('https://a.example', 'zoommtg')",
        "INSERT INTO browser_hsts_hosts (host, include_subdomains, expires_at) VALUES ('a.example', 1, 9)",
        "INSERT INTO browser_blocking_exceptions (host) VALUES ('a.example')",
        "INSERT INTO browser_popup_sites (host) VALUES ('a.example')",
        "INSERT INTO browser_cookie_exceptions (host) VALUES ('a.example')",
        "INSERT INTO browser_logins (id, origin, username, created_at) VALUES ('l1', 'https://a.example', 'ada', 1)",
        "INSERT INTO browser_login_never_sites (origin) VALUES ('https://b.example')",
      ].map((sql: string): { sql: string; parameters: [] } => ({ sql, parameters: [] })),
    );

    await new Migrator(database, browserMigrations).migrate();

    for (const table of [
      'history_visits',
      'bookmarks',
      'site_permissions',
      'site_zoom',
      'site_icons',
      'browser_app_link_answers',
      'browser_hsts_hosts',
      'browser_blocking_exceptions',
      'browser_popup_sites',
      'browser_cookie_exceptions',
      'browser_logins',
      'browser_login_never_sites',
    ]) {
      expect(await database.query(`SELECT profile_id FROM ${table}`, []), table).toEqual([{ profile_id: 'default' }]);
    }
    expect(await database.query('SELECT id, name FROM browser_profiles', [])).toEqual([
      { id: 'default', name: 'Personal' },
    ]);
  });
});
