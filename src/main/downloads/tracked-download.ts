import type { DownloadEntry } from '@shared/downloads/download-entry';
import { DownloadState } from '@shared/downloads/download-state';

import type { AttachedDownloadSession } from './attached-download-session';
import type { DownloadHandle } from './download-handle';
import type { StoredDownload } from './stored-download';
import { TransferRate } from './transfer-rate';

/**
 * The download manager's working copy of one download: what the windows see, what the history keeps,
 * and the running download behind it, if there is one.
 */
export class TrackedDownload {
  public url: string = '';
  public urlChain: ReadonlyArray<string> = [];
  public pageUrl: string | undefined = undefined;
  public fileName: string = '';
  public savePath: string = '';
  /**
   * Where the partial file was kept when Orbit quit before it finished (Chromium deletes the file
   * being written as it shuts down); empty when it is only at {@link savePath}.
   */
  public partialPath: string = '';
  public mimeType: string = '';
  public totalBytes: number = 0;
  public receivedBytes: number = 0;
  public state: DownloadState = DownloadState.Progressing;
  public eTag: string = '';
  public lastModified: string = '';
  public isDangerous: boolean = false;
  public isPrivate: boolean = false;
  public sessionLabel: string = '';
  /** The session it came from this run, so it can be dropped when that session goes away. */
  public source: AttachedDownloadSession | undefined = undefined;
  public startedAt: number = 0;
  public finishedAt: number | undefined = undefined;
  /** Whether an interrupted download can carry on rather than start again. */
  public resumable: boolean = false;
  /** The running download; none once it has ended, or when it came from an earlier run. */
  public handle: DownloadHandle | undefined = undefined;
  public readonly rate: TransferRate = new TransferRate();
  public lastPublishedAt: number = 0;
  public lastPersistedAt: number = 0;

  public constructor(public readonly id: string) {}

  /**
   * Brings back a download from the history.
   * @param record The stored download.
   * @returns Returns the working copy.
   */
  public static fromStored(record: StoredDownload): TrackedDownload {
    const tracked: TrackedDownload = new TrackedDownload(record.id);
    tracked.url = record.url;
    tracked.urlChain = record.urlChain;
    tracked.pageUrl = record.pageUrl;
    tracked.fileName = record.fileName;
    tracked.savePath = record.savePath;
    tracked.partialPath = record.partialPath === record.savePath ? '' : record.partialPath;
    tracked.mimeType = record.mimeType;
    tracked.totalBytes = record.totalBytes;
    tracked.receivedBytes = record.receivedBytes;
    tracked.state = record.state;
    tracked.eTag = record.eTag;
    tracked.lastModified = record.lastModified;
    tracked.isDangerous = record.isDangerous;
    tracked.sessionLabel = record.sessionLabel;
    tracked.startedAt = record.startedAt;
    tracked.finishedAt = record.finishedAt;
    return tracked;
  }

  /** The address to ask for when starting again: the first of the chain, before any redirects. */
  public get originalUrl(): string {
    return this.urlChain[0] ?? this.url;
  }

  public toEntry(): DownloadEntry {
    const bytesPerSecond: number = this.state === DownloadState.Progressing ? this.rate.bytesPerSecond() : 0;
    const remaining: number = this.totalBytes - this.receivedBytes;
    return {
      id: this.id,
      url: this.url,
      pageUrl: this.pageUrl,
      fileName: this.fileName,
      savePath: this.savePath,
      mimeType: this.mimeType,
      totalBytes: this.totalBytes,
      receivedBytes: this.receivedBytes,
      bytesPerSecond,
      secondsLeft: bytesPerSecond > 0 && this.totalBytes > 0 ? Math.max(0, remaining / bytesPerSecond) : undefined,
      state: this.state,
      canResume: this.state === DownloadState.Paused || (this.state === DownloadState.Interrupted && this.resumable),
      isDangerous: this.isDangerous,
      isPrivate: this.isPrivate,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
    };
  }

  public toStored(): StoredDownload {
    return {
      id: this.id,
      url: this.url,
      urlChain: this.urlChain,
      pageUrl: this.pageUrl,
      fileName: this.fileName,
      savePath: this.savePath,
      partialPath: this.partialPath === '' ? this.savePath : this.partialPath,
      mimeType: this.mimeType,
      totalBytes: this.totalBytes,
      receivedBytes: this.receivedBytes,
      state: this.state,
      eTag: this.eTag,
      lastModified: this.lastModified,
      isDangerous: this.isDangerous,
      sessionLabel: this.sessionLabel,
      startedAt: this.startedAt,
      finishedAt: this.finishedAt,
    };
  }
}
