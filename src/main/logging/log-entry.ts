import type { LogLevel } from './log-level';

/**
 * One line of the log, already free of secrets.
 */
export interface LogEntry {
  readonly time: Date;
  readonly level: LogLevel;
  readonly area: string;
  readonly message: string;
}
