import type { DockAppId } from '@shared/dock/dock-app-id';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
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
    hasChosenIcon: false,
    partition: `persist:dock-${id}`,
    isMuted: false,
    userAgent: DockUserAgent.Orbit,
    zoomFactor: 1,
    ...overrides,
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
    await store.save(record('2', { isMuted: true, iconUrl: 'data:image/png;base64,AQID', hasChosenIcon: true }), 1);
    const loaded: ReadonlyArray<DockAppRecord> = await new DockAppStore(database).list();
    expect(loaded).toEqual([
      record('1'),
      record('2', { isMuted: true, iconUrl: 'data:image/png;base64,AQID', hasChosenIcon: true }),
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
