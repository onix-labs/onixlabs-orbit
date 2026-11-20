import { formatLogEntry } from './format-log-entry';
import type { LogEntry } from './log-entry';
import { LogLevel } from './log-level';
import { LogSink } from './log-sink';

/**
 * Writes log entries to the terminal, for development.
 */
export class ConsoleLogSink extends LogSink {
  public write(entry: LogEntry): void {
    const line: string = formatLogEntry(entry);
    if (entry.level === LogLevel.Error || entry.level === LogLevel.Warn) {
      console.error(line);
    } else {
      console.log(line);
    }
  }

  public async flush(): Promise<void> {
    await Promise.resolve();
  }
}
