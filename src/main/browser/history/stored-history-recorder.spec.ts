import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import type { HistoryEntry } from '@shared/browser/history-entry';
import { describe, expect, it } from 'vitest';

import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { HistoryStore } from './history-store';
import { StoredHistoryRecorder } from './stored-history-recorder';

async function settle(): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 0);
  });
}

describe('StoredHistoryRecorder', (): void => {
  it('records visits until it is stopped', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const store: HistoryStore = new HistoryStore(database, defaultProfileId, (): number => 1_000);
    const recorder: StoredHistoryRecorder = new StoredHistoryRecorder(store, new AppLogger([], LogLevel.Error));
    recorder.visited('https://a.example/', 'A');
    await settle();
    recorder.stop();
    recorder.visited('https://b.example/', 'B');
    await settle();
    const entries: ReadonlyArray<HistoryEntry> = await store.search({ text: '', limit: 10 });
    expect(entries.map((entry: HistoryEntry): string => entry.title)).toEqual(['A']);
  });
});
