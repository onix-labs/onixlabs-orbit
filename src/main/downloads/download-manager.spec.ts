import { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import type { DownloadList } from '@shared/downloads/download-list';
import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import { InProcessDatabase } from '../storage/in-process-database';
import { orbitMigrations } from '../storage/migrations/orbit-migrations';
import { Migrator } from '../storage/migrator';
import { WebSessionKind } from '../web/web-session-kind';
import { Clock } from './clock';
import { DownloadConfirmer } from './download-confirmer';
import type { DownloadDoneListener } from './download-done-listener';
import { DownloadFiles } from './download-files';
import { DownloadHandle } from './download-handle';
import type { AttachedDownloadSession } from './attached-download-session';
import { DownloadManager } from './download-manager';
import { downloadMigrations } from './download-migrations';
import { DownloadNotifier } from './download-notifier';
import { DownloadOutcome } from './download-outcome';
import type { DownloadPrompt } from './download-prompt';
import { DownloadReporter } from './download-reporter';
import { DownloadSession } from './download-session';
import { DownloadSettingsStore } from './download-settings-store';
import { DownloadStore } from './download-store';
import { DownloadUpdate } from './download-update';
import type { DownloadUpdateListener } from './download-update-listener';
import type { InterruptedDownload } from './interrupted-download';
import type { StoredDownload } from './stored-download';
import type { WillDownloadListener } from './will-download-listener';
import { WindowFocus } from './window-focus';

class FakeHandle extends DownloadHandle {
  public path: string = '';
  public askedAt: string | undefined = undefined;
  public received: number = 0;
  public paused: boolean = false;
  public resumable: boolean = true;
  public cancelled: boolean = false;
  public resumed: number = 0;
  private readonly updateListeners: Array<DownloadUpdateListener> = [];
  private readonly doneListeners: Array<DownloadDoneListener> = [];

  public constructor(
    private readonly address: string,
    private readonly name: string,
    private readonly type: string = 'application/zip',
    private readonly total: number = 1000,
  ) {
    super();
  }

  public url(): string {
    return this.address;
  }

  public urlChain(): ReadonlyArray<string> {
    return [this.address];
  }

  public fileName(): string {
    return this.name;
  }

  public mimeType(): string {
    return this.type;
  }

  public totalBytes(): number {
    return this.total;
  }

  public receivedBytes(): number {
    return this.received;
  }

  public savePath(): string {
    return this.path;
  }

  public setSavePath(path: string): void {
    this.path = path;
  }

  public askForSavePath(path: string): void {
    this.askedAt = path;
  }

  public eTag(): string {
    return '"v1"';
  }

  public lastModified(): string {
    return 'Wed, 18 Nov 2026 10:00:00 GMT';
  }

  public canResume(): boolean {
    return this.resumable;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public pause(): void {
    this.paused = true;
  }

  public resume(): void {
    this.paused = false;
    this.resumed++;
  }

  public cancel(): void {
    this.cancelled = true;
    this.finish(DownloadOutcome.Cancelled);
  }

  public onUpdated(listener: DownloadUpdateListener): void {
    this.updateListeners.push(listener);
  }

  public onDone(listener: DownloadDoneListener): void {
    this.doneListeners.push(listener);
  }

  public progress(received: number, update: DownloadUpdate = DownloadUpdate.Progressing): void {
    this.received = received;
    for (const listener of this.updateListeners) {
      listener(update);
    }
  }

  public finish(outcome: DownloadOutcome): void {
    if (outcome === DownloadOutcome.Completed) {
      this.received = this.total;
    }
    for (const listener of this.doneListeners) {
      listener(outcome);
    }
  }
}

class FakeSession extends DownloadSession {
  public readonly resumed: Array<InterruptedDownload> = [];
  public readonly downloaded: Array<string> = [];
  private listener: WillDownloadListener | undefined = undefined;

  public onWillDownload(listener: WillDownloadListener): void {
    this.listener = listener;
  }

  public resumeInterrupted(download: InterruptedDownload): void {
    this.resumed.push(download);
  }

  public download(url: string): void {
    this.downloaded.push(url);
  }

  public start(handle: FakeHandle, pageUrl: string | undefined = 'https://example.com/page'): FakeHandle {
    this.listener?.(handle, pageUrl);
    return handle;
  }
}

class FakeFiles extends DownloadFiles {
  public readonly sizes: Map<string, number> = new Map<string, number>();
  public readonly folder: Array<string> = [];
  public readonly opened: Array<string> = [];
  public readonly revealed: Array<string> = [];

  public async size(path: string): Promise<number | undefined> {
    return Promise.resolve(this.sizes.get(path));
  }

  public async names(_folder: string): Promise<ReadonlyArray<string>> {
    return Promise.resolve([...this.folder]);
  }

  public async open(path: string): Promise<void> {
    this.opened.push(path);
    return Promise.resolve();
  }

  public reveal(path: string): void {
    this.revealed.push(path);
  }

  public async keep(path: string, keptPath: string): Promise<boolean> {
    const size: number | undefined = this.sizes.get(path);
    if (size !== undefined) {
      this.sizes.set(keptPath, size);
    }
    return Promise.resolve(size !== undefined);
  }

  public async move(from: string, to: string): Promise<void> {
    const size: number | undefined = this.sizes.get(from);
    if (size === undefined) {
      throw new Error(`Nothing at ${from}.`);
    }
    this.sizes.delete(from);
    this.sizes.set(to, size);
    return Promise.resolve();
  }

  public async remove(path: string): Promise<void> {
    this.sizes.delete(path);
    return Promise.resolve();
  }
}

class FakeNotifier extends DownloadNotifier {
  public readonly shown: Array<string> = [];

  public notify(title: string, body: string): void {
    this.shown.push(`${title}: ${body}`);
  }
}

class FakeFocus extends WindowFocus {
  public windowId: number | undefined = 7;

  public focusedWindowId(): number | undefined {
    return this.windowId;
  }
}

class FakeReporter extends DownloadReporter {
  public readonly changes: Array<DownloadEntry> = [];
  public readonly lists: Array<DownloadList> = [];
  public readonly dangers: Array<number> = [];

  public changed(entry: DownloadEntry): void {
    this.changes.push(entry);
  }

  public listChanged(list: DownloadList): void {
    this.lists.push(list);
  }

  public dangerDetected(_entry: DownloadEntry, windowId: number): void {
    this.dangers.push(windowId);
  }
}

class FakeConfirmer extends DownloadConfirmer {
  public readonly asked: Array<string> = [];
  public answer: boolean = true;

  public async confirm(prompt: DownloadPrompt): Promise<boolean> {
    this.asked.push(prompt.message);
    return Promise.resolve(this.answer);
  }
}

class FakeClock extends Clock {
  public time: number = 1_000_000;

  public now(): number {
    return this.time;
  }
}

async function settle(): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 0);
  });
}

describe('DownloadManager', (): void => {
  let database: InProcessDatabase;
  let store: DownloadStore;
  let settings: DownloadSettingsStore;
  let files: FakeFiles;
  let confirmer: FakeConfirmer;
  let notifier: FakeNotifier;
  let focus: FakeFocus;
  let reporter: FakeReporter;
  let clock: FakeClock;
  let nextId: number;
  let session: FakeSession;
  let manager: DownloadManager;

  function createManager(): DownloadManager {
    return new DownloadManager({
      store,
      settings,
      files,
      confirmer,
      notifier,
      focus,
      reporter,
      clock,
      ids: (): string => `d${String(nextId++)}`,
      logger: new AppLogger([], LogLevel.Error),
    });
  }

  function only(): DownloadEntry {
    const entry: DownloadEntry | undefined = manager.list().entries[0];
    if (entry === undefined) {
      throw new Error('No download.');
    }
    return entry;
  }

  beforeEach(async (): Promise<void> => {
    database = new InProcessDatabase();
    await new Migrator(database, [...orbitMigrations, ...downloadMigrations]).migrate();
    store = new DownloadStore(database);
    settings = new DownloadSettingsStore(database, '/Users/me/Downloads');
    await settings.load();
    files = new FakeFiles();
    confirmer = new FakeConfirmer();
    notifier = new FakeNotifier();
    focus = new FakeFocus();
    reporter = new FakeReporter();
    clock = new FakeClock();
    nextId = 1;
    session = new FakeSession();
    manager = createManager();
    await manager.restore();
    manager.attach({ session, kind: WebSessionKind.Browser, label: 'Browser' });
  });

  it('saves into the download folder without overwriting a file', async (): Promise<void> => {
    files.folder.push('Report.zip');
    await manager.restore();
    const first: FakeHandle = session.start(new FakeHandle('https://example.com/report.zip', 'report.zip'));
    const second: FakeHandle = session.start(new FakeHandle('https://example.com/report.zip', 'report.zip'));
    expect(first.path).toBe('/Users/me/Downloads/report (1).zip');
    expect(second.path).toBe('/Users/me/Downloads/report (2).zip');
    expect(manager.list().entries.map((entry: DownloadEntry): string => entry.fileName)).toContain('report (2).zip');
  });

  it('asks where to save when the user wants to choose', async (): Promise<void> => {
    await settings.update({ askWhereToSave: true });
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    expect(handle.askedAt).toBe('/Users/me/Downloads/a.zip');
    expect(handle.path).toBe('');
    handle.finish(DownloadOutcome.Cancelled);
    expect(manager.list().entries).toEqual([]);
  });

  it('reports progress, speed and time left, at most four times a second', (): void => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    const before: number = reporter.changes.length;
    clock.time += 100;
    handle.progress(100);
    clock.time += 100;
    handle.progress(200);
    expect(reporter.changes.length).toBe(before);
    clock.time += 300;
    handle.progress(500);
    expect(reporter.changes.length).toBe(before + 1);
    const entry: DownloadEntry = only();
    expect(entry.receivedBytes).toBe(500);
    expect(entry.bytesPerSecond).toBe(1000);
    expect(entry.secondsLeft).toBe(0.5);
  });

  it('pauses, resumes and cancels', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    await manager.run({ id: only().id, command: DownloadCommand.Pause });
    expect(handle.paused).toBe(true);
    expect(only().state).toBe(DownloadState.Paused);
    await manager.run({ id: only().id, command: DownloadCommand.Resume });
    expect(handle.paused).toBe(false);
    expect(only().state).toBe(DownloadState.Progressing);
    await manager.run({ id: only().id, command: DownloadCommand.Cancel });
    expect(handle.cancelled).toBe(true);
    expect(only().state).toBe(DownloadState.Cancelled);
  });

  it('refuses a command that does not fit the state', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    await expect(manager.run({ id: only().id, command: DownloadCommand.Open })).rejects.toThrow(/Can't open/);
    await expect(manager.run({ id: 'missing', command: DownloadCommand.Pause })).rejects.toThrow(/no download/);
  });

  it('retries a cancelled download in place', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip')).cancel();
    const id: string = only().id;
    await manager.run({ id, command: DownloadCommand.Retry });
    expect(session.downloaded).toEqual(['https://example.com/a.zip']);
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'), undefined);
    expect(manager.list().entries).toHaveLength(1);
    expect(only()).toMatchObject({ id, state: DownloadState.Progressing, pageUrl: 'https://example.com/page' });
  });

  it('retries under the same name, though the folder still listed the cancelled file', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    expect(handle.path).toBe('/Users/me/Downloads/a.zip');
    // Chromium had not yet deleted the cancelled file when Orbit looked at the folder.
    files.folder.push('a.zip');
    handle.cancel();
    await manager.restore();
    await manager.run({ id: only().id, command: DownloadCommand.Retry });
    const again: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'), undefined);
    expect(again.path).toBe('/Users/me/Downloads/a.zip');
  });

  it('opens, reveals and removes a finished download', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip')).finish(DownloadOutcome.Completed);
    const id: string = only().id;
    await manager.run({ id, command: DownloadCommand.Open });
    await manager.run({ id, command: DownloadCommand.Reveal });
    expect(files.opened).toEqual(['/Users/me/Downloads/a.zip']);
    expect(files.revealed).toEqual(['/Users/me/Downloads/a.zip']);
    await manager.run({ id, command: DownloadCommand.Remove });
    expect(manager.list().entries).toEqual([]);
    expect(reporter.lists.at(-1)?.entries).toEqual([]);
  });

  it('clears finished downloads and keeps running ones', (): void => {
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip')).finish(DownloadOutcome.Completed);
    clock.time += 1;
    session.start(new FakeHandle('https://example.com/b.zip', 'b.zip'));
    const list: DownloadList = manager.clearFinished();
    expect(list.entries.map((entry: DownloadEntry): string => entry.fileName)).toEqual(['b.zip']);
  });

  it('notifies when a download finishes while no Orbit window has focus', (): void => {
    focus.windowId = undefined;
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip')).finish(DownloadOutcome.Completed);
    expect(notifier.shown).toEqual(['Download finished: a.zip']);
  });

  it('opens safe files when they finish only if the user asked', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.pdf', 'a.pdf')).finish(DownloadOutcome.Completed);
    expect(files.opened).toEqual([]);
    await settings.update({ openSafeFilesWhenDone: true });
    session.start(new FakeHandle('https://example.com/b.pdf', 'b.pdf')).finish(DownloadOutcome.Completed);
    expect(files.opened).toEqual(['/Users/me/Downloads/b.pdf']);
  });

  it('never opens archives or other active files by itself', async (): Promise<void> => {
    await settings.update({ openSafeFilesWhenDone: true });
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip')).finish(DownloadOutcome.Completed);
    expect(files.opened).toEqual([]);
  });

  it('holds a dangerous file and asks the focused window', async (): Promise<void> => {
    await settings.update({ openSafeFilesWhenDone: true });
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/setup', 'setup.dmg', ''));
    expect(handle.paused).toBe(true);
    expect(only()).toMatchObject({ state: DownloadState.AwaitingConfirmation, isDangerous: true });
    expect(reporter.dangers).toEqual([7]);
    await manager.run({ id: only().id, command: DownloadCommand.Keep });
    expect(handle.paused).toBe(false);
    handle.finish(DownloadOutcome.Completed);
    expect(only().state).toBe(DownloadState.Completed);
    // Dangerous files are never opened automatically.
    expect(files.opened).toEqual([]);
  });

  it('keeps a dangerous file only once the user agrees in a system dialog', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/setup', 'setup.pkg', ''));
    confirmer.answer = false;
    await manager.run({ id: only().id, command: DownloadCommand.Keep });
    expect(confirmer.asked).toEqual(['Keep “setup.pkg”?']);
    expect(handle.paused).toBe(true);
    expect(only().state).toBe(DownloadState.AwaitingConfirmation);
  });

  it('asks in a system dialog before opening a dangerous file', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/setup', 'setup.pkg', ''));
    await manager.run({ id: only().id, command: DownloadCommand.Keep });
    handle.finish(DownloadOutcome.Completed);
    confirmer.answer = false;
    await manager.run({ id: only().id, command: DownloadCommand.Open });
    expect(files.opened).toEqual([]);
    confirmer.answer = true;
    await manager.run({ id: only().id, command: DownloadCommand.Open });
    expect(files.opened).toEqual(['/Users/me/Downloads/setup.pkg']);
  });

  it('opens a safe file without asking', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.pdf', 'a.pdf')).finish(DownloadOutcome.Completed);
    await manager.run({ id: only().id, command: DownloadCommand.Open });
    expect(confirmer.asked).toEqual([]);
  });

  it('throws away a dangerous file the user discards', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/x', 'x.exe', ''));
    await manager.run({ id: only().id, command: DownloadCommand.Discard });
    expect(handle.cancelled).toBe(true);
    expect(manager.list().entries).toEqual([]);
  });

  it('keeps private-window downloads out of the history', async (): Promise<void> => {
    const privateSession: FakeSession = new FakeSession();
    manager.attach({ session: privateSession, kind: WebSessionKind.Private, label: 'Private 1' });
    privateSession.start(new FakeHandle('https://example.com/p.zip', 'p.zip')).finish(DownloadOutcome.Completed);
    expect(only().isPrivate).toBe(true);
    await settle();
    await expect(store.list()).resolves.toEqual([]);
  });

  it('drops a private window’s downloads when the window has gone, and keeps the rest', (): void => {
    const privateSession: FakeSession = new FakeSession();
    const privateWindow: AttachedDownloadSession = {
      session: privateSession,
      kind: WebSessionKind.Private,
      label: 'Private window',
    };
    manager.attach(privateWindow);
    privateSession.start(new FakeHandle('https://example.com/done.zip', 'done.zip')).finish(DownloadOutcome.Completed);
    const running: FakeHandle = privateSession.start(new FakeHandle('https://example.com/running.zip', 'running.zip'));
    session.start(new FakeHandle('https://example.com/kept.zip', 'kept.zip')).finish(DownloadOutcome.Completed);
    expect(manager.list().entries).toHaveLength(3);

    manager.detach(privateWindow);
    expect(running.cancelled).toBe(true);
    expect(manager.list().entries.map((entry: DownloadEntry): string => entry.fileName)).toEqual(['kept.zip']);
    privateSession.start(new FakeHandle('https://example.com/late.zip', 'late.zip'));
    expect(manager.list().entries).toHaveLength(1);
  });

  it('carries on after a restart from the partial file', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/big.iso.zip', 'big.zip'));
    clock.time += 5000;
    handle.progress(400);
    files.sizes.set('/Users/me/Downloads/big.zip', 450);
    await manager.stop();
    // Chromium deletes the file it was writing as it shuts down; the kept copy is what remains.
    files.sizes.delete('/Users/me/Downloads/big.zip');
    expect(files.sizes.get('/Users/me/Downloads/.big.zip.orbit-partial')).toBe(450);

    manager = createManager();
    await manager.restore();
    const restarted: FakeSession = new FakeSession();
    manager.attach({ session: restarted, kind: WebSessionKind.Browser, label: 'Browser' });
    expect(only()).toMatchObject({ state: DownloadState.Interrupted, canResume: true, receivedBytes: 400 });
    const offer: DownloadList = manager.takeResumeOffer();
    expect(offer.entries).toHaveLength(1);
    expect(manager.takeResumeOffer().entries).toEqual([]);

    await manager.run({ id: only().id, command: DownloadCommand.Resume });
    expect(restarted.resumed).toEqual([
      {
        path: '/Users/me/Downloads/big.zip',
        urlChain: ['https://example.com/big.iso.zip'],
        mimeType: 'application/zip',
        offset: 400,
        length: 1000,
        lastModified: 'Wed, 18 Nov 2026 10:00:00 GMT',
        eTag: '"v1"',
        startedAt: 1_000_000,
      },
    ]);
    // The partial file is back where the download writes.
    expect(files.sizes.get('/Users/me/Downloads/big.zip')).toBe(450);
    expect(files.sizes.has('/Users/me/Downloads/.big.zip.orbit-partial')).toBe(false);
    const revived: FakeHandle = new FakeHandle('https://example.com/big.iso.zip', 'big.zip');
    revived.path = '/Users/me/Downloads/big.zip';
    revived.paused = true;
    restarted.start(revived, undefined);
    expect(revived.resumed).toBe(1);
    revived.finish(DownloadOutcome.Completed);
    expect(manager.list().entries).toHaveLength(1);
    expect(only().state).toBe(DownloadState.Completed);
  });

  it('records Chromium ending downloads at quit as interrupted, not cancelled', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    await manager.stop();
    handle.finish(DownloadOutcome.Cancelled);
    await settle();
    const stored: ReadonlyArray<StoredDownload> = await store.list();
    expect(stored[0]?.state).toBe(DownloadState.Progressing);
  });

  it('deletes the kept partial file of a download the user removes after a restart', async (): Promise<void> => {
    const handle: FakeHandle = session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    handle.progress(100);
    files.sizes.set('/Users/me/Downloads/a.zip', 100);
    await manager.stop();
    files.sizes.delete('/Users/me/Downloads/a.zip');
    manager = createManager();
    await manager.restore();
    expect(files.sizes.has('/Users/me/Downloads/.a.zip.orbit-partial')).toBe(true);
    await manager.run({ id: only().id, command: DownloadCommand.Remove });
    expect(manager.list().entries).toEqual([]);
    expect(files.sizes.size).toBe(0);
  });

  it('offers only a fresh start when the partial file is gone', async (): Promise<void> => {
    session.start(new FakeHandle('https://example.com/a.zip', 'a.zip'));
    await manager.stop();
    manager = createManager();
    await manager.restore();
    expect(only()).toMatchObject({ state: DownloadState.Interrupted, canResume: false });
    expect(manager.takeResumeOffer().entries).toEqual([]);
  });
});
