import { describe, expect, it } from 'vitest';

import { AppLogger } from './app-logger';
import type { LogEntry } from './log-entry';
import { LogLevel } from './log-level';
import { LogSink } from './log-sink';

class MemoryLogSink extends LogSink {
  public readonly entries: Array<LogEntry> = [];

  public write(entry: LogEntry): void {
    this.entries.push(entry);
  }

  public async flush(): Promise<void> {
    await Promise.resolve();
  }
}

describe('AppLogger', (): void => {
  it('hides secrets before a sink sees the message', (): void => {
    const sink: MemoryLogSink = new MemoryLogSink();
    new AppLogger([sink], LogLevel.Debug).info('ai', 'using key sk-abcdefghijklmnopqrstuv');
    expect(sink.entries[0]?.message).toBe('using key [redacted]');
  });

  it('hides secrets carried in an attached error', (): void => {
    const sink: MemoryLogSink = new MemoryLogSink();
    new AppLogger([sink], LogLevel.Debug).error('mail', 'failed', new Error('token=abcdefgh12345678'));
    expect(sink.entries[0]?.message).not.toContain('abcdefgh12345678');
  });

  it('drops entries below its floor', (): void => {
    const sink: MemoryLogSink = new MemoryLogSink();
    new AppLogger([sink], LogLevel.Warn).info('app', 'started');
    expect(sink.entries).toHaveLength(0);
  });
});
