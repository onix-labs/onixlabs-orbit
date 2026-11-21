/**
 * A visit as Neo kept it in `history.json` (Neo's `HistoryEntry`).
 */
export interface NeoVisit {
  readonly url: string;
  readonly title: string;
  /** Milliseconds since the Unix epoch. */
  readonly visitedAt: number;
}
