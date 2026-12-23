import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import type { SavedWindow } from './saved-window';
import { SessionRecorder } from './session-recorder';
import { SessionStore } from './session-store';

function window(url: string): SavedWindow {
  return { placement: undefined, tabs: [{ url, title: url, isPinned: false }], activeIndex: 0, lock: undefined };
}

describe('SessionRecorder', (): void => {
  let store: SessionStore;
  let recorder: SessionRecorder;

  beforeEach(async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const logger: AppLogger = new AppLogger([], LogLevel.Error);
    store = new SessionStore(database, logger);
    recorder = new SessionRecorder(store, logger);
  });

  afterEach((): void => {
    vi.useRealTimers();
  });

  it('writes the windows a moment after they change', async (): Promise<void> => {
    vi.useFakeTimers();
    recorder.update(1, window('https://a.example/'));
    expect(await store.load()).toBeUndefined();
    await vi.advanceTimersByTimeAsync(1000);
    expect((await store.load())?.windows).toHaveLength(1);
  });

  it('forgets a closed window, but not the last one', async (): Promise<void> => {
    recorder.update(1, window('https://a.example/'));
    recorder.update(2, window('https://b.example/'));
    recorder.closed(1);
    recorder.closed(2);
    await recorder.flush();
    expect((await store.load())?.windows.map((saved: SavedWindow): string | undefined => saved.tabs[0]?.url)).toEqual([
      'https://b.example/',
    ]);
  });

  it('keeps closed windows to reopen, across a restart', async (): Promise<void> => {
    recorder.update(1, window('https://a.example/'));
    recorder.update(2, window('https://b.example/'));
    recorder.closed(1);
    await recorder.flush();
    const reloaded: SessionRecorder = new SessionRecorder(store, new AppLogger([], LogLevel.Error));
    reloaded.restoreClosedWindows((await store.load())?.closedWindows ?? []);
    expect(reloaded.hasClosedWindow).toBe(true);
    expect(reloaded.takeClosedWindow()?.tabs[0]?.url).toBe('https://a.example/');
    expect(reloaded.takeClosedWindow()).toBeUndefined();
  });

  it('forgets the windows of a deleted profile, open and closed, and keeps the rest', async (): Promise<void> => {
    recorder.update(1, { ...window('https://a.example/'), profileId: 'work' });
    recorder.update(2, window('https://b.example/'));
    recorder.update(3, { ...window('https://c.example/'), profileId: 'work' });
    recorder.closed(3);
    recorder.forgetProfile('work');
    expect(recorder.hasClosedWindow).toBe(false);
    await recorder.flush();
    expect((await store.load())?.windows.map((saved: SavedWindow): string | undefined => saved.tabs[0]?.url)).toEqual([
      'https://b.example/',
    ]);
  });

  it('keeps which profile a window is in', async (): Promise<void> => {
    recorder.update(1, { ...window('https://a.example/'), profileId: 'work' });
    await recorder.flush();
    expect((await store.load())?.windows[0]?.profileId).toBe('work');
  });

  it('keeps every window when the app quits', async (): Promise<void> => {
    recorder.update(1, window('https://a.example/'));
    recorder.update(2, window('https://b.example/'));
    await recorder.quit();
    recorder.closed(1);
    recorder.closed(2);
    await recorder.flush();
    expect((await store.load())?.windows).toHaveLength(2);
  });
});
