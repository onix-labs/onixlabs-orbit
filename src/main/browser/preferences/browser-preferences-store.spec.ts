import type { BrowserPreferences } from '@shared/browser/browser-preferences';
import { defaultBrowserPreferences } from '@shared/browser/default-browser-preferences';
import { PdfHandling } from '@shared/browser/pdf-handling';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { browserMigrations } from '../storage/browser-migrations';
import { BrowserPreferencesStore } from './browser-preferences-store';

describe('BrowserPreferencesStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
  });

  it('starts with the defaults', async (): Promise<void> => {
    const store: BrowserPreferencesStore = new BrowserPreferencesStore(database, createSilentLogger());
    await store.load();
    expect(store.preferences).toEqual(defaultBrowserPreferences);
  });

  it('keeps a change across a restart', async (): Promise<void> => {
    await new BrowserPreferencesStore(database, createSilentLogger()).update({
      ...defaultBrowserPreferences,
      pdfs: PdfHandling.Download,
    });
    const reloaded: BrowserPreferencesStore = new BrowserPreferencesStore(database, createSilentLogger());
    await reloaded.load();
    expect(reloaded.preferences.pdfs).toBe(PdfHandling.Download);
  });

  it('tells its listeners of each change kept', async (): Promise<void> => {
    const store: BrowserPreferencesStore = new BrowserPreferencesStore(database, createSilentLogger());
    const heard: Array<ReadonlyArray<string>> = [];
    store.onChanged((preferences: BrowserPreferences): void => {
      heard.push(preferences.spellCheckLanguages);
    });

    await store.update({ ...defaultBrowserPreferences, spellCheckLanguages: ['fr'] });

    expect(heard).toEqual([['fr']]);
  });

  it('gives a preference added later its default, keeping the rest', async (): Promise<void> => {
    await database.transaction([
      { sql: 'INSERT INTO browser_preferences (id, state) VALUES (1, \'{"pdfs":"download"}\')', parameters: [] },
    ]);
    const store: BrowserPreferencesStore = new BrowserPreferencesStore(database, createSilentLogger());
    await store.load();
    expect(store.preferences).toEqual({ ...defaultBrowserPreferences, pdfs: PdfHandling.Download });
  });

  it('falls back to the defaults for a damaged row', async (): Promise<void> => {
    await database.transaction([
      { sql: 'INSERT INTO browser_preferences (id, state) VALUES (1, \'{"pdfs":"run"}\')', parameters: [] },
    ]);
    const store: BrowserPreferencesStore = new BrowserPreferencesStore(database, createSilentLogger());
    await store.load();
    expect(store.preferences).toEqual(defaultBrowserPreferences);
  });
});
