/**
 * One visit to a page.
 */
export interface HistoryEntry {
  readonly id: number;
  readonly url: string;
  readonly title: string;
  /** When, in milliseconds since 1970. */
  readonly visitedAt: number;
}
