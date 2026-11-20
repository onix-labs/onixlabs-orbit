import { inspect } from 'node:util';

import { redactSecrets } from '@shared/redaction/redact-secrets';

import type { LogEntry } from './log-entry';
import { LogLevel } from './log-level';
import type { LogSink } from './log-sink';

const levelRank: ReadonlyMap<LogLevel, number> = new Map<LogLevel, number>([
  [LogLevel.Debug, 0],
  [LogLevel.Info, 1],
  [LogLevel.Warn, 2],
  [LogLevel.Error, 3],
]);

/**
 * The main process's log. Every message, and every error attached to one, has its secrets hidden
 * before any sink sees it, so no caller can forget to.
 */
export class AppLogger {
  public constructor(
    private readonly sinks: ReadonlyArray<LogSink>,
    private readonly floor: LogLevel,
  ) {}

  public debug(area: string, message: string): void {
    this.log(LogLevel.Debug, area, message);
  }

  public info(area: string, message: string): void {
    this.log(LogLevel.Info, area, message);
  }

  public warn(area: string, message: string, error?: unknown): void {
    this.log(LogLevel.Warn, area, this.describe(message, error));
  }

  public error(area: string, message: string, error?: unknown): void {
    this.log(LogLevel.Error, area, this.describe(message, error));
  }

  public async flush(): Promise<void> {
    await Promise.all(this.sinks.map(async (sink: LogSink): Promise<void> => sink.flush()));
  }

  private log(level: LogLevel, area: string, message: string): void {
    if ((levelRank.get(level) ?? 0) < (levelRank.get(this.floor) ?? 0)) {
      return;
    }
    const entry: LogEntry = {
      time: new Date(),
      level,
      area,
      message: redactSecrets(message),
    };
    for (const sink of this.sinks) {
      sink.write(entry);
    }
  }

  private describe(message: string, error: unknown): string {
    if (error === undefined) {
      return message;
    }
    if (error instanceof Error) {
      return `${message} ${error.name}: ${error.message}${error.stack === undefined ? '' : `\n${error.stack}`}`;
    }
    return `${message} ${inspect(error)}`;
  }
}
