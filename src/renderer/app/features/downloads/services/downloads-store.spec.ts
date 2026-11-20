import { TestBed } from '@angular/core/testing';
import { PebbleConfirm } from '@pebble/services/pebble-confirm';
import type { ConfirmOptions } from '@pebble/services/confirm-options';
import { PebbleToasts } from '@pebble/services/pebble-toasts';
import type { ToastMessage } from '@pebble/services/toast-message';
import { DownloadCommand } from '@shared/downloads/download-command';
import type { DownloadCommandRequest } from '@shared/downloads/download-command-request';
import type { DownloadEntry } from '@shared/downloads/download-entry';
import { DownloadState } from '@shared/downloads/download-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../../core/platform/preview-orbit-bridge';
import { sampleDownload } from '../testing/sample-download';
import { DownloadsStore } from './downloads-store';

class AnsweringConfirm {
  public readonly asked: Array<ConfirmOptions> = [];

  public constructor(private readonly answer: boolean) {}

  public async ask(options: ConfirmOptions): Promise<boolean> {
    this.asked.push(options);
    return Promise.resolve(this.answer);
  }
}

async function settle(): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 0);
  });
}

describe('DownloadsStore', (): void => {
  let bridge: PreviewOrbitBridge;

  function createStore(confirmAnswer: boolean = true): DownloadsStore {
    TestBed.configureTestingModule({
      providers: [
        { provide: OrbitBridge, useValue: bridge },
        { provide: PebbleConfirm, useValue: new AnsweringConfirm(confirmAnswer) },
      ],
    });
    return TestBed.inject(DownloadsStore);
  }

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
  });

  it('mirrors the downloads and their progress', async (): Promise<void> => {
    bridge.downloads.add(sampleDownload());
    const store: DownloadsStore = createStore();
    await store.start();
    expect(store.entries()).toHaveLength(1);
    expect(store.progress()).toBe(0.5);
    bridge.downloads.change(sampleDownload({ receivedBytes: 3_000_000 }));
    expect(store.progress()).toBe(0.75);
  });

  it('puts a new download first', async (): Promise<void> => {
    bridge.downloads.add(sampleDownload());
    const store: DownloadsStore = createStore();
    await store.start();
    bridge.downloads.change(sampleDownload({ id: 'd2', fileName: 'newer.zip', startedAt: 2000 }));
    expect(store.entries().map((entry: DownloadEntry): string => entry.fileName)).toEqual(['newer.zip', 'report.zip']);
  });

  it('forwards commands and follows the answer', async (): Promise<void> => {
    bridge.downloads.add(sampleDownload());
    const store: DownloadsStore = createStore();
    await store.start();
    await store.run(sampleDownload(), DownloadCommand.Pause);
    expect(store.entries()[0]?.state).toBe(DownloadState.Paused);
  });

  it('asks before keeping a dangerous file, and keeps it when the user agrees', async (): Promise<void> => {
    const store: DownloadsStore = createStore(true);
    await store.start();
    bridge.downloads.warn(sampleDownload({ fileName: 'setup.dmg', state: DownloadState.AwaitingConfirmation }));
    await settle();
    expect(TestBed.inject(PebbleConfirm)).toMatchObject({ asked: [{ heading: 'Keep this file?' }] });
    expect(
      bridge.downloads.commands.map((request: DownloadCommandRequest): DownloadCommand => request.command),
    ).toEqual([DownloadCommand.Keep]);
  });

  it('discards a dangerous file the user does not want', async (): Promise<void> => {
    const store: DownloadsStore = createStore(false);
    await store.start();
    bridge.downloads.warn(sampleDownload({ state: DownloadState.AwaitingConfirmation }));
    await settle();
    expect(bridge.downloads.commands[0]?.command).toBe(DownloadCommand.Discard);
    expect(store.entries()).toEqual([]);
  });

  it('offers to carry on downloads the last run left unfinished', async (): Promise<void> => {
    const unfinished: DownloadEntry = sampleDownload({
      state: DownloadState.Interrupted,
      canResume: true,
    });
    bridge.downloads.add(unfinished);
    bridge.downloads.resumeOffer = [unfinished];
    const store: DownloadsStore = createStore();
    await store.start();
    const toasts: PebbleToasts = TestBed.inject(PebbleToasts);
    expect(toasts.toasts()[0]?.message).toBe("“report.zip” didn't finish last time.");
    const toast: ToastMessage | undefined = toasts.toasts()[0];
    if (toast !== undefined) {
      toasts.runAction(toast);
    }
    await settle();
    expect(bridge.downloads.commands).toEqual([{ id: 'd1', command: DownloadCommand.Resume }]);
  });
});
