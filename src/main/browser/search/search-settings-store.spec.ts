import { SearchEngine } from '@shared/browser/search-engine';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { browserMigrations } from '../storage/browser-migrations';
import { SearchSettingsStore } from './search-settings-store';

describe('SearchSettingsStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
  });

  it('searches with DuckDuckGo, with suggestions, until the user chooses', async (): Promise<void> => {
    const store: SearchSettingsStore = new SearchSettingsStore(database, createSilentLogger());
    await store.load();
    expect(store.searchUrl()).toBe('https://duckduckgo.com/?q=%s');
    expect(store.settings.suggestionsEnabled).toBe(true);
  });

  it('keeps the chosen engine across a restart', async (): Promise<void> => {
    const store: SearchSettingsStore = new SearchSettingsStore(database, createSilentLogger());
    await store.update({ engine: SearchEngine.Bing, customUrl: '', suggestionsEnabled: false });
    expect(store.searchUrl()).toBe('https://www.bing.com/search?q=%s');
    const reloaded: SearchSettingsStore = new SearchSettingsStore(database, createSilentLogger());
    await reloaded.load();
    expect(reloaded.searchUrl()).toBe('https://www.bing.com/search?q=%s');
    expect(reloaded.settings.suggestionsEnabled).toBe(false);
  });

  it('refuses a custom engine without %s and keeps what it had', async (): Promise<void> => {
    const store: SearchSettingsStore = new SearchSettingsStore(database, createSilentLogger());
    await expect(
      store.update({ engine: SearchEngine.Custom, customUrl: 'https://find.example/', suggestionsEnabled: true }),
    ).rejects.toThrow();
    expect(store.searchUrl()).toBe('https://duckduckgo.com/?q=%s');
  });
});
