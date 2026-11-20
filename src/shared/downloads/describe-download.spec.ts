import { describe, expect, it } from 'vitest';

import { describeDownload } from './describe-download';
import { DownloadCommand } from './download-command';
import { downloadCommandsFor } from './download-commands-for';
import type { DownloadEntry } from './download-entry';
import { DownloadState } from './download-state';
import { isFinishedDownload } from './is-finished-download';

const entry: DownloadEntry = {
  id: 'd1',
  url: 'https://example.com/big.zip',
  pageUrl: undefined,
  fileName: 'big.zip',
  savePath: '/Downloads/big.zip',
  mimeType: 'application/zip',
  totalBytes: 40_000_000,
  receivedBytes: 12_000_000,
  bytesPerSecond: 2_100_000,
  secondsLeft: 15,
  state: DownloadState.Progressing,
  canResume: true,
  isDangerous: false,
  isPrivate: false,
  startedAt: 0,
  finishedAt: undefined,
};

describe('describeDownload', (): void => {
  it('shows progress, speed and time left while downloading', (): void => {
    expect(describeDownload(entry)).toBe('12 MB of 40 MB · 2.1 MB/s · 15 seconds left');
  });

  it('shows only what is known when the size is not', (): void => {
    expect(describeDownload({ ...entry, totalBytes: 0, bytesPerSecond: 0, secondsLeft: undefined })).toBe('12 MB');
  });

  it('names the other states', (): void => {
    expect(describeDownload({ ...entry, state: DownloadState.Paused })).toBe('Paused · 12 MB of 40 MB');
    expect(describeDownload({ ...entry, state: DownloadState.Completed })).toBe('40 MB');
    expect(describeDownload({ ...entry, state: DownloadState.Cancelled })).toBe('Cancelled');
    expect(describeDownload({ ...entry, state: DownloadState.Interrupted, canResume: false })).toBe('Failed');
  });
});

describe('downloadCommandsFor', (): void => {
  it('offers what makes sense for the state', (): void => {
    expect(downloadCommandsFor(entry)).toEqual([DownloadCommand.Pause, DownloadCommand.Cancel]);
    expect(downloadCommandsFor({ ...entry, state: DownloadState.AwaitingConfirmation })).toEqual([
      DownloadCommand.Keep,
      DownloadCommand.Discard,
    ]);
    expect(downloadCommandsFor({ ...entry, state: DownloadState.Interrupted, canResume: false })).toEqual([
      DownloadCommand.Retry,
      DownloadCommand.Remove,
    ]);
  });
});

describe('isFinishedDownload', (): void => {
  it('keeps interrupted downloads that can still carry on', (): void => {
    expect(isFinishedDownload({ ...entry, state: DownloadState.Completed })).toBe(true);
    expect(isFinishedDownload({ ...entry, state: DownloadState.Interrupted, canResume: true })).toBe(false);
    expect(isFinishedDownload({ ...entry, state: DownloadState.Interrupted, canResume: false })).toBe(true);
    expect(isFinishedDownload(entry)).toBe(false);
  });
});
