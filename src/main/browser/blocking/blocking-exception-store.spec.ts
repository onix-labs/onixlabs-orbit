import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { BlockingExceptionStore } from './blocking-exception-store';

describe('BlockingExceptionStore', (): void => {
  let database: InProcessDatabase;

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
  });

  it('keeps the sites blocking is off for across a restart', async (): Promise<void> => {
    const store: BlockingExceptionStore = new BlockingExceptionStore(database, defaultProfileId);
    await store.add('News.Example');
    await store.add('a.example');
    const reloaded: BlockingExceptionStore = new BlockingExceptionStore(database, defaultProfileId);
    await reloaded.load();
    expect(reloaded.sites).toEqual(['a.example', 'news.example']);
    expect(reloaded.has('NEWS.example')).toBe(true);
    await reloaded.remove('news.example');
    const again: BlockingExceptionStore = new BlockingExceptionStore(database, defaultProfileId);
    await again.load();
    expect(again.sites).toEqual(['a.example']);
  });
});
