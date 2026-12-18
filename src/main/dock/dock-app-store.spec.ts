import type { DockAppId } from '@shared/dock/dock-app-id';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import type { Migration } from '../storage/migration';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import type { SqliteRow } from '../storage/sqlite-row';
import type { SqliteStatement } from '../storage/sqlite-statement';
import type { DockAppRecord } from './dock-app-record';
import { DockAppStore } from './dock-app-store';
import { dockMigrations } from './dock-migrations';

function appId(suffix: string): DockAppId {
  const id: string = `00000000-0000-4000-8000-${suffix.padStart(12, '0')}`;
  if (!isDockAppId(id)) {
    throw new Error(`${id} is not an app id.`);
  }
  return id;
}

function record(suffix: string, overrides: Partial<DockAppRecord> = {}): DockAppRecord {
  const id: DockAppId = appId(suffix);
  return {
    id,
    name: `App ${suffix}`,
    homeUrl: 'https://web.whatsapp.com/',
    iconUrl: undefined,
    iconSource: DockIconSource.AppIcon,
    partition: `persist:dock-${id}`,
    isMuted: false,
    userAgent: DockUserAgent.Orbit,
    zoomFactor: 1,
    unreadSource: DockUnreadSource.Automatic,
    ...overrides,
  };
}

/** A row as Orbit kept apps before it remembered where the icon comes from. */
function oldRow(suffix: string, hasChosenIcon: number): SqliteStatement {
  const id: DockAppId = appId(suffix);
  return {
    sql:
      'INSERT INTO dock_apps (id, name, home_url, icon_url, has_chosen_icon, partition, position) ' +
      "VALUES (?, 'App', 'https://web.whatsapp.com/', 'data:image/png;base64,AQID', ?, ?, ?)",
    parameters: [id, hasChosenIcon, `persist:dock-${id}`, Number(suffix)],
  };
}

describe('DockAppStore', (): void => {
  let database: InProcessDatabase;
  let store: DockAppStore;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...dockMigrations]).migrate();
    store = new DockAppStore(database);
  });

  it('keeps apps in dock order across a restart', async (): Promise<void> => {
    await store.save(record('1'), 0);
    await store.save(
      record('2', { isMuted: true, iconUrl: 'data:image/png;base64,AQID', iconSource: DockIconSource.Chosen }),
      1,
    );
    const loaded: ReadonlyArray<DockAppRecord> = await new DockAppStore(database).list();
    expect(loaded).toEqual([
      record('1'),
      record('2', { isMuted: true, iconUrl: 'data:image/png;base64,AQID', iconSource: DockIconSource.Chosen }),
    ]);
  });

  it('saves changes without moving the app or its session', async (): Promise<void> => {
    await store.save(record('1'), 0);
    await store.save(record('2'), 1);
    await store.save(record('1', { name: 'Work chat', userAgent: DockUserAgent.Chrome }), 99);
    const loaded: ReadonlyArray<DockAppRecord> = await store.list();
    expect(loaded.map((app: DockAppRecord): string => app.name)).toEqual(['Work chat', 'App 2']);
    expect(loaded[0]?.userAgent).toBe(DockUserAgent.Chrome);
    expect(loaded[0]?.partition).toBe(record('1').partition);
  });

  it('reorders and removes apps', async (): Promise<void> => {
    await store.save(record('1'), 0);
    await store.save(record('2'), 1);
    await store.save(record('3'), 2);
    await store.saveOrder([appId('3'), appId('1'), appId('2')]);
    await store.remove(appId('1'));
    const loaded: ReadonlyArray<DockAppRecord> = await store.list();
    expect(loaded.map((app: DockAppRecord): string => app.name)).toEqual(['App 3', 'App 2']);
  });

  it('keeps which of the site’s icons an app takes', async (): Promise<void> => {
    await store.save(record('1', { iconSource: DockIconSource.Favicon }), 0);
    expect((await store.list())[0]?.iconSource).toBe(DockIconSource.Favicon);
  });

  it('reads a chosen picture from has_chosen_icon, as an older Orbit keeps only that', async (): Promise<void> => {
    await store.save(record('1', { iconSource: DockIconSource.Favicon }), 0);
    await store.save(record('2', { iconSource: DockIconSource.Chosen }), 1);
    await database.transaction([
      { sql: "UPDATE dock_apps SET has_chosen_icon = 1 WHERE name = 'App 1'", parameters: [] },
      { sql: "UPDATE dock_apps SET has_chosen_icon = 0 WHERE name = 'App 2'", parameters: [] },
    ]);
    expect((await store.list()).map((app: DockAppRecord): DockIconSource => app.iconSource)).toEqual([
      DockIconSource.Chosen,
      DockIconSource.AppIcon,
    ]);
  });

  it('keeps which signal an app’s unread count follows, and reads an unknown one as automatic', async (): Promise<void> => {
    await store.save(record('1', { unreadSource: DockUnreadSource.Badge }), 0);
    await store.save(record('2'), 1);
    await database.transaction([
      { sql: "UPDATE dock_apps SET unread_source = 'sometime' WHERE name = 'App 2'", parameters: [] },
    ]);
    expect((await store.list()).map((app: DockAppRecord): DockUnreadSource => app.unreadSource)).toEqual([
      DockUnreadSource.Badge,
      DockUnreadSource.Automatic,
    ]);
  });

  it('skips a row that no longer passes its checks', async (): Promise<void> => {
    await store.save(record('1'), 0);
    await database.transaction([
      {
        sql: "INSERT INTO dock_apps (id, name, home_url, partition, position) VALUES ('bad', 'Bad', 'file:///etc', 'x', 1)",
        parameters: [],
      },
    ]);
    expect(await store.list()).toHaveLength(1);
  });
});

describe('the dock migrations', (): void => {
  const iconSources: number = 153;
  const unreadSources: number = 154;

  it('give apps with a chosen picture the chosen source, and the rest the site’s app icon', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    const before: ReadonlyArray<Migration> = dockMigrations.filter(
      (migration: Migration): boolean => migration.version < iconSources,
    );
    await new Migrator(database, [...orbitMigrations, ...before]).migrate();
    await database.transaction([oldRow('1', 0), oldRow('2', 1)]);

    await new Migrator(database, [...orbitMigrations, ...dockMigrations]).migrate();

    const loaded: ReadonlyArray<DockAppRecord> = await new DockAppStore(database).list();
    expect(loaded.map((app: DockAppRecord): DockIconSource => app.iconSource)).toEqual([
      DockIconSource.AppIcon,
      DockIconSource.Chosen,
    ]);
    expect(loaded.every((app: DockAppRecord): boolean => app.iconUrl === 'data:image/png;base64,AQID')).toBe(true);
    const rows: ReadonlyArray<SqliteRow> = await database.query(
      'SELECT icon_source FROM dock_apps ORDER BY position',
      [],
    );
    expect(rows.map((row: SqliteRow): unknown => row['icon_source'])).toEqual(['app-icon', 'chosen']);
  });

  it('leave every app docked before on Orbit’s own unread rule', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    const before: ReadonlyArray<Migration> = dockMigrations.filter(
      (migration: Migration): boolean => migration.version < unreadSources,
    );
    await new Migrator(database, [...orbitMigrations, ...before]).migrate();
    await database.transaction([oldRow('1', 0), oldRow('2', 1)]);

    await new Migrator(database, [...orbitMigrations, ...dockMigrations]).migrate();

    const loaded: ReadonlyArray<DockAppRecord> = await new DockAppStore(database).list();
    expect(loaded.map((app: DockAppRecord): DockUnreadSource => app.unreadSource)).toEqual([
      DockUnreadSource.Automatic,
      DockUnreadSource.Automatic,
    ]);
  });
});
