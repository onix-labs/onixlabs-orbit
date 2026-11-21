import type { BrowserLayout } from '@shared/browser/browser-layout';
import { defaultBrowserLayout } from '@shared/browser/default-browser-layout';
import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { BrowserLayoutStore } from './browser-layout-store';

describe('BrowserLayoutStore', (): void => {
  it('keeps the side panel’s width and folded sections across a restart', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const store: BrowserLayoutStore = new BrowserLayoutStore(database, createSilentLogger());
    await store.load();
    expect(store.layout).toEqual(defaultBrowserLayout);
    await store.update({ sidePanelWidth: 320, showsTabs: false, showsBookmarks: true });
    const reopened: BrowserLayout = await (async (): Promise<BrowserLayout> => {
      const again: BrowserLayoutStore = new BrowserLayoutStore(database, createSilentLogger());
      await again.load();
      return again.layout;
    })();
    expect(reopened).toEqual({ sidePanelWidth: 320, showsTabs: false, showsBookmarks: true });
  });

  it('refuses a width the divider can’t reach, and reads a broken row as the default', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const store: BrowserLayoutStore = new BrowserLayoutStore(database, createSilentLogger());
    await expect(store.update({ ...defaultBrowserLayout, sidePanelWidth: 4000 })).rejects.toThrow();
    await database.transaction([{ sql: "INSERT INTO browser_layout (id, state) VALUES (1, '{oops')", parameters: [] }]);
    await store.load();
    expect(store.layout).toEqual(defaultBrowserLayout);
  });
});
