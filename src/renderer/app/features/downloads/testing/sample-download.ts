import type { DownloadEntry } from '@shared/downloads/download-entry';
import { DownloadState } from '@shared/downloads/download-state';

/**
 * A download for tests: a zip, halfway through.
 * @param changes What differs from the sample.
 * @returns Returns the download.
 */
export function sampleDownload(changes: Partial<DownloadEntry> = {}): DownloadEntry {
  return {
    id: 'd1',
    url: 'https://files.example.com/report.zip',
    pageUrl: 'https://example.com/reports',
    fileName: 'report.zip',
    savePath: '/Users/preview/Downloads/report.zip',
    mimeType: 'application/zip',
    totalBytes: 4_000_000,
    receivedBytes: 2_000_000,
    bytesPerSecond: 1_000_000,
    secondsLeft: 2,
    state: DownloadState.Progressing,
    canResume: false,
    isDangerous: false,
    isPrivate: false,
    startedAt: 1000,
    finishedAt: undefined,
    ...changes,
  };
}
