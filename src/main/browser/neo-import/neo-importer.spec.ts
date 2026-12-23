import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { join } from 'node:path';

import { NeoImportStatus } from '@shared/browser/neo-import-status';
import type { NeoImportResult } from '@shared/browser/neo-import-result';
import type { BookmarkNode } from '@shared/browser/bookmark-node';
import type { HistoryEntry } from '@shared/browser/history-entry';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { createSilentLogger } from '../../testing/create-silent-logger';
import { BookmarkStore } from '../bookmarks/bookmark-store';
import { FileChooser } from '../bookmarks/file-chooser';
import { HistoryStore } from '../history/history-store';
import { browserMigrations } from '../storage/browser-migrations';
import { NeoImporter } from './neo-importer';
import { NodeNeoFiles } from './node-neo-files';

const fixtures: string = join(__dirname, 'fixtures', 'neo');

class ChosenFolder extends FileChooser {
  public folder: string | undefined = undefined;

  public async chooseToOpen(): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  public async chooseFolder(): Promise<string | undefined> {
    return Promise.resolve(this.folder);
  }

  public async chooseToSave(): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }
}

describe('NeoImporter', (): void => {
  let bookmarks: BookmarkStore;
  let history: HistoryStore;
  let chooser: ChosenFolder;

  function importer(neoFolder: string): NeoImporter {
    return new NeoImporter(new NodeNeoFiles(), chooser, bookmarks, history, neoFolder, createSilentLogger());
  }

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    bookmarks = new BookmarkStore(database, defaultProfileId);
    await bookmarks.load();
    history = new HistoryStore(database, defaultProfileId);
    chooser = new ChosenFolder();
  });

  it('brings Neo’s bookmarks into a folder of their own, web addresses only', async (): Promise<void> => {
    const result: NeoImportResult = await importer(fixtures).import({ chooseFolder: false });
    expect(result).toMatchObject({ status: NeoImportStatus.Imported, folder: fixtures, bookmarks: 2 });
    const folder: BookmarkNode | undefined = bookmarks.bookmarks.root.children.at(-1);
    expect(folder?.title).toBe('Imported from Neo');
    expect(folder?.children.map((node: BookmarkNode): string => node.title)).toEqual(['ONIXLabs', 'Reading']);
    expect(folder?.children[1]?.children.map((node: BookmarkNode): string | undefined => node.url)).toEqual([
      'https://example.com/',
    ]);
  });

  it('adds Neo’s visits at their own times, and nothing already there on a second import', async (): Promise<void> => {
    const first: NeoImportResult = await importer(fixtures).import({ chooseFolder: false });
    expect(first).toMatchObject({ bookmarks: 2, skippedBookmarks: 0, visits: 2, skippedVisits: 0 });
    const second: NeoImportResult = await importer(fixtures).import({ chooseFolder: false });
    expect(second).toMatchObject({ bookmarks: 0, skippedBookmarks: 2, visits: 0, skippedVisits: 2 });
    // No second folder for nothing.
    expect(bookmarks.bookmarks.root.children).toHaveLength(1);
    const entries: ReadonlyArray<HistoryEntry> = await history.search({ text: '', limit: 10 });
    expect(entries.map((entry: HistoryEntry): string => entry.url).sort()).toEqual([
      'https://example.com/',
      'https://onixlabs.io/',
    ]);
  });

  it('offers Neo’s docked websites, named as Neo named them', async (): Promise<void> => {
    const result: NeoImportResult = await importer(fixtures).import({ chooseFolder: false });
    expect(result.dockedApps).toEqual([
      { name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', isMuted: false },
      { name: 'Team chat', homeUrl: 'https://chat.example/', isMuted: true },
    ]);
  });

  it('says when Neo’s data isn’t there, and reads a folder the user chooses instead', async (): Promise<void> => {
    const missing: string = join(__dirname, 'fixtures', 'nowhere');
    await expect(importer(missing).import({ chooseFolder: false })).resolves.toMatchObject({
      status: NeoImportStatus.NotFound,
      folder: missing,
      bookmarks: 0,
    });
    await expect(importer(missing).import({ chooseFolder: true })).resolves.toMatchObject({
      status: NeoImportStatus.Cancelled,
    });
    chooser.folder = fixtures;
    await expect(importer(missing).import({ chooseFolder: true })).resolves.toMatchObject({
      status: NeoImportStatus.Imported,
      bookmarks: 2,
    });
  });
});
