import type { LogEntry } from './log-entry';

/**
 * Formats a log entry as one line of text.
 * @param entry The entry.
 * @returns Returns the line, without a line break.
 */
export function formatLogEntry(entry: LogEntry): string {
  return `${entry.time.toISOString()} ${entry.level.toUpperCase().padEnd(5)} [${entry.area}] ${entry.message}`;
}
