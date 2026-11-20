import type { LogEntry } from './log-entry';

/**
 * Somewhere log entries are written.
 */
export abstract class LogSink {
  public abstract write(entry: LogEntry): void;

  public abstract flush(): Promise<void>;
}
