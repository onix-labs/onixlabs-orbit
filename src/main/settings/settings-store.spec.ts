import { ColorScheme } from '@shared/models/color-scheme';
import { defaultSettings } from '@shared/models/default-settings';
import type { OrbitSettings } from '@shared/models/orbit-settings';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { SettingsStore } from './settings-store';

describe('SettingsStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, orbitMigrations).migrate();
  });

  it('starts with the defaults', async (): Promise<void> => {
    await expect(new SettingsStore(database).load()).resolves.toEqual(defaultSettings);
  });

  it('keeps a change across a restart', async (): Promise<void> => {
    await new SettingsStore(database).update({ colorScheme: ColorScheme.Dark });
    const reloaded: OrbitSettings = await new SettingsStore(database).load();
    expect(reloaded.colorScheme).toBe(ColorScheme.Dark);
  });

  it('never offers the setup wizard to an Orbit in use before there was one', async (): Promise<void> => {
    await database.transaction([
      { sql: 'INSERT INTO settings (key, value) VALUES (?, ?)', parameters: ['colorScheme', '"dark"'] },
    ]);
    expect((await new SettingsStore(database).load()).isSetupDone).toBe(true);
  });

  it('remembers that setup is unfinished across a restart', async (): Promise<void> => {
    await new SettingsStore(database).update({ isSetupDone: false });
    expect((await new SettingsStore(database).load()).isSetupDone).toBe(false);
  });

  it('falls back to the default for a stored value that is no longer valid', async (): Promise<void> => {
    await database.transaction([
      { sql: 'INSERT INTO settings (key, value) VALUES (?, ?)', parameters: ['colorScheme', '"purple"'] },
    ]);
    const loaded: OrbitSettings = await new SettingsStore(database).load();
    expect(loaded.colorScheme).toBe(defaultSettings.colorScheme);
  });

  it('refuses an invalid change and keeps the current settings', async (): Promise<void> => {
    const store: SettingsStore = new SettingsStore(database);
    await expect(store.update({ homePage: 'file:///etc/passwd' })).rejects.toThrow();
    expect(store.settings).toEqual(defaultSettings);
  });

  it('tells listeners about a change', async (): Promise<void> => {
    const store: SettingsStore = new SettingsStore(database);
    const seen: Array<OrbitSettings> = [];
    store.onChanged((settings: OrbitSettings): void => {
      seen.push(settings);
    });
    await store.update({ colorScheme: ColorScheme.Light });
    expect(seen.map((settings: OrbitSettings): ColorScheme => settings.colorScheme)).toEqual([ColorScheme.Light]);
  });
});
