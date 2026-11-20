import { AppLogger } from '../logging/app-logger';
import { LogLevel } from '../logging/log-level';
import type { LogEntry } from '../logging/log-entry';
import { LogSink } from '../logging/log-sink';

class CollectingSink extends LogSink {
  public constructor(private readonly entries: Array<LogEntry>) {
    super();
  }

  public write(entry: LogEntry): void {
    this.entries.push(entry);
  }

  public async flush(): Promise<void> {
    await Promise.resolve();
  }
}

/**
 * A logger for tests that keeps what it is told.
 * @param entries Where to keep the entries.
 * @returns Returns the logger.
 */
export function createSilentLogger(entries: Array<LogEntry> = []): AppLogger {
  return new AppLogger([new CollectingSink(entries)], LogLevel.Debug);
}
