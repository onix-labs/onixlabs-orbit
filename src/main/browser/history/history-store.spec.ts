import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { HistoryEntry } from '@shared/browser/history-entry';
import { beforeEach, describe, expect, it } from 'vitest';

import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { HistoryStore } from './history-store';
import type { VisitedPage } from './visited-page';

describe('HistoryStore', (): void => {
  let clock: number;
  let store: HistoryStore;

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    clock = 1_000;
    store = new HistoryStore(database, defaultProfileId, (): number => clock++);
  });

  function titles(entries: ReadonlyArray<HistoryEntry>): ReadonlyArray<string> {
    return entries.map((entry: HistoryEntry): string => entry.title);
  }

  it('lists visits newest first', async (): Promise<void> => {
    await store.add('https://a.example/', 'A');
    await store.add('https://b.example/', 'B');
    expect(titles(await store.search({ text: '', limit: 10 }))).toEqual(['B', 'A']);
  });

  it('finds visits by address or title', async (): Promise<void> => {
    await store.add('https://orbit.example/', 'Home');
    await store.add('https://other.example/', 'Orbit news');
    await store.add('https://unrelated.example/', 'Weather');
    expect(titles(await store.search({ text: 'orbit', limit: 10 }))).toEqual(['Orbit news', 'Home']);
  });

  it('takes % and _ in the words literally', async (): Promise<void> => {
    await store.add('https://a.example/', '100% cotton');
    await store.add('https://b.example/', '100 cotton');
    expect(titles(await store.search({ text: '100%', limit: 10 }))).toEqual(['100% cotton']);
  });

  it('pages through older visits', async (): Promise<void> => {
    await store.add('https://a.example/', 'A');
    await store.add('https://b.example/', 'B');
    const [newest] = await store.search({ text: '', limit: 1 });
    expect(titles(await store.search({ text: '', limit: 10, before: newest?.visitedAt }))).toEqual(['A']);
  });

  it('gives the latest visit the title the page told later', async (): Promise<void> => {
    await store.add('https://a.example/', 'https://a.example/');
    await store.retitle('https://a.example/', 'A page');
    expect(titles(await store.search({ text: '', limit: 10 }))).toEqual(['A page']);
  });

  it('ranks the most visited pages first', async (): Promise<void> => {
    await store.add('https://a.example/', 'A');
    await store.add('https://b.example/', 'B');
    await store.add('https://b.example/', 'B');
    const pages: ReadonlyArray<VisitedPage> = await store.mostVisited('example', 5);
    expect(pages.map((page: VisitedPage): string => page.url)).toEqual(['https://b.example/', 'https://a.example/']);
    expect(pages[0]?.visits).toBe(2);
  });

  it('removes one visit, or all of them', async (): Promise<void> => {
    await store.add('https://a.example/', 'A');
    await store.add('https://b.example/', 'B');
    const [newest] = await store.search({ text: '', limit: 1 });
    await store.remove(newest?.id ?? -1);
    expect(titles(await store.search({ text: '', limit: 10 }))).toEqual(['A']);
    await store.clear();
    expect(await store.search({ text: '', limit: 10 })).toEqual([]);
  });

  it('clears the visits from a time on, keeping the earlier ones', async (): Promise<void> => {
    await store.add('https://a.example/', 'A');
    await store.add('https://b.example/', 'B');
    await store.add('https://a.example/', 'A again');
    const [newest] = await store.search({ text: '', limit: 1 });
    await store.clear(newest?.visitedAt ?? 0);
    expect(titles(await store.search({ text: '', limit: 10 }))).toEqual(['B', 'A']);
  });
});
