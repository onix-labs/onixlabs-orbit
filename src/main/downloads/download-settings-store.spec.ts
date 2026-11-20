import type { DownloadSettings } from '@shared/downloads/download-settings';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { downloadMigrations } from './download-migrations';
import { DownloadSettingsStore } from './download-settings-store';

describe('DownloadSettingsStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...downloadMigrations]).migrate();
  });

  it('starts in the system downloads folder, without asking or opening files', async (): Promise<void> => {
    await expect(new DownloadSettingsStore(database, '/Users/me/Downloads').load()).resolves.toEqual({
      folder: '/Users/me/Downloads',
      askWhereToSave: false,
      openSafeFilesWhenDone: false,
    });
  });

  it('keeps changes across a restart', async (): Promise<void> => {
    const store: DownloadSettingsStore = new DownloadSettingsStore(database, '/Users/me/Downloads');
    await store.update({ askWhereToSave: true });
    await store.setFolder('/Volumes/Big/Downloads');
    const reloaded: DownloadSettings = await new DownloadSettingsStore(database, '/Users/me/Downloads').load();
    expect(reloaded).toEqual({ folder: '/Volumes/Big/Downloads', askWhereToSave: true, openSafeFilesWhenDone: false });
  });

  it('falls back to the default for a stored value that is no longer valid', async (): Promise<void> => {
    await database.transaction([
      { sql: 'INSERT INTO download_settings (key, value) VALUES (?, ?)', parameters: ['askWhereToSave', '"yes"'] },
    ]);
    const loaded: DownloadSettings = await new DownloadSettingsStore(database, '/D').load();
    expect(loaded.askWhereToSave).toBe(false);
  });

  it('tells listeners about a change', async (): Promise<void> => {
    const store: DownloadSettingsStore = new DownloadSettingsStore(database, '/D');
    const seen: Array<boolean> = [];
    store.onChanged((settings: DownloadSettings): void => {
      seen.push(settings.openSafeFilesWhenDone);
    });
    await store.update({ openSafeFilesWhenDone: true });
    expect(seen).toEqual([true]);
  });
});
