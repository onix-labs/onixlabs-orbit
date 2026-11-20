import type { DownloadItem } from 'electron';

import type { DownloadDoneListener } from './download-done-listener';
import { DownloadHandle } from './download-handle';
import { DownloadOutcome } from './download-outcome';
import { DownloadUpdate } from './download-update';
import type { DownloadUpdateListener } from './download-update-listener';

/**
 * {@link DownloadHandle} over Electron's `DownloadItem`.
 */
export class ElectronDownloadHandle extends DownloadHandle {
  public constructor(private readonly item: DownloadItem) {
    super();
  }

  public url(): string {
    return this.item.getURL();
  }

  public urlChain(): ReadonlyArray<string> {
    return this.item.getURLChain();
  }

  public fileName(): string {
    return this.item.getFilename();
  }

  public mimeType(): string {
    return this.item.getMimeType();
  }

  public totalBytes(): number {
    return this.item.getTotalBytes();
  }

  public receivedBytes(): number {
    return this.item.getReceivedBytes();
  }

  public savePath(): string {
    return this.item.getSavePath();
  }

  public setSavePath(path: string): void {
    this.item.setSavePath(path);
  }

  public askForSavePath(path: string): void {
    // Without a save path, Electron asks with the system's save dialog once the event returns.
    this.item.setSaveDialogOptions({ defaultPath: path });
  }

  public eTag(): string {
    return this.item.getETag();
  }

  public lastModified(): string {
    return this.item.getLastModifiedTime();
  }

  public canResume(): boolean {
    return this.item.canResume();
  }

  public isPaused(): boolean {
    return this.item.isPaused();
  }

  public pause(): void {
    this.item.pause();
  }

  public resume(): void {
    this.item.resume();
  }

  public cancel(): void {
    this.item.cancel();
  }

  public onUpdated(listener: DownloadUpdateListener): void {
    this.item.on('updated', (_event: Electron.Event, state: 'progressing' | 'interrupted'): void => {
      listener(state === 'interrupted' ? DownloadUpdate.Interrupted : DownloadUpdate.Progressing);
    });
  }

  public onDone(listener: DownloadDoneListener): void {
    this.item.on('done', (_event: Electron.Event, state: 'completed' | 'cancelled' | 'interrupted'): void => {
      switch (state) {
        case 'completed':
          listener(DownloadOutcome.Completed);
          break;
        case 'cancelled':
          listener(DownloadOutcome.Cancelled);
          break;
        case 'interrupted':
          listener(DownloadOutcome.Interrupted);
          break;
      }
    });
  }
}
