import type { Stats } from 'node:fs';
import { appendFile, rename, stat } from 'node:fs/promises';

import { formatLogEntry } from './format-log-entry';
import type { LogEntry } from './log-entry';
import { LogSink } from './log-sink';

const flushDelayMilliseconds: number = 250;
const maximumBytes: number = 5 * 1024 * 1024;

/**
 * Writes log entries to a file, batched so logging never waits on the disk, and rotated to `.1`
 * once the file passes 5 MB.
 */
export class FileLogSink extends LogSink {
  private pending: Array<string> = [];
  private timer: NodeJS.Timeout | undefined = undefined;
  private writing: Promise<void> = Promise.resolve();

  public constructor(private readonly path: string) {
    super();
  }

  public write(entry: LogEntry): void {
    this.pending.push(formatLogEntry(entry));
    this.timer ??= setTimeout((): void => {
      void this.flush();
    }, flushDelayMilliseconds);
  }

  public async flush(): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    const lines: Array<string> = this.pending;
    this.pending = [];
    await this.writing;
    this.writing = this.append(lines);
    await this.writing;
  }

  private async append(lines: ReadonlyArray<string>): Promise<void> {
    if (lines.length === 0) {
      return;
    }
    try {
      await this.rotateIfFull();
      await appendFile(this.path, `${lines.join('\n')}\n`, { mode: 0o600 });
    } catch (error: unknown) {
      // The log is the last place to report a failure to write the log.
      console.error('Orbit could not write its log file.', error);
    }
  }

  private async rotateIfFull(): Promise<void> {
    try {
      const stats: Stats = await stat(this.path);
      if (stats.size > maximumBytes) {
        await rename(this.path, `${this.path}.1`);
      }
    } catch {
      // No file yet: nothing to rotate.
    }
  }
}
