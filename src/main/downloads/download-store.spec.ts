import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { downloadMigrations } from './download-migrations';
import { DownloadStore } from './download-store';
import type { StoredDownload } from './stored-download';

const download: StoredDownload = {
  id: 'd1',
  url: 'https://cdn.example.com/a.zip',
  urlChain: ['https://example.com/a.zip', 'https://cdn.example.com/a.zip'],
  pageUrl: undefined,
  fileName: 'a.zip',
  savePath: '/Downloads/a.zip',
  partialPath: '/Downloads/a.zip',
  mimeType: 'application/zip',
  totalBytes: 2000,
  receivedBytes: 500,
  state: DownloadState.Progressing,
  eTag: '"abc"',
  lastModified: '',
  isDangerous: false,
  sessionLabel: 'Browser',
  startedAt: 10,
  finishedAt: undefined,
};

describe('DownloadStore', (): void => {
  let database: InProcessDatabase;
  let store: DownloadStore;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...downloadMigrations]).migrate();
    store = new DownloadStore(database);
  });

  it('keeps everything needed to carry a download on', async (): Promise<void> => {
    await store.save(download);
    await expect(store.list()).resolves.toEqual([download]);
  });

  it('updates a download in place, and lists the newest first', async (): Promise<void> => {
    await store.save(download);
    await store.save({ ...download, receivedBytes: 2000, state: DownloadState.Completed, finishedAt: 20 });
    await store.save({ ...download, id: 'd2', startedAt: 30, pageUrl: 'https://example.com/' });
    const listed: ReadonlyArray<StoredDownload> = await store.list();
    expect(listed.map((stored: StoredDownload): string => stored.id)).toEqual(['d2', 'd1']);
    expect(listed[1]).toMatchObject({ state: DownloadState.Completed, finishedAt: 20 });
  });

  it('skips rows it can no longer read', async (): Promise<void> => {
    await store.save(download);
    await database.transaction([{ sql: "UPDATE downloads SET state = 'exploded'", parameters: [] }]);
    await expect(store.list()).resolves.toEqual([]);
  });

  it('removes downloads', async (): Promise<void> => {
    await store.save(download);
    await store.remove(['d1']);
    await expect(store.list()).resolves.toEqual([]);
  });
});
