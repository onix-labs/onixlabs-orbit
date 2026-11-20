import type { HistoryEntry } from '@shared/browser/history-entry';

/**
 * The visits of one day, for the history page.
 */
export interface HistoryDay {
  readonly label: string;
  readonly entries: ReadonlyArray<HistoryEntry>;
}
