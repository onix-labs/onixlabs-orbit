import type { SyncWindow } from './sync-window';

/**
 * A search a calendar server is asked for: events with the words, starting in the spans beyond
 * what Orbit keeps on this computer.
 */
export interface RemoteSearch {
  /** The words typed, each wanted (from `searchWordsOf`). */
  readonly words: ReadonlyArray<string>;
  /** The spans to look in: before the kept window, and after it. */
  readonly spans: ReadonlyArray<SyncWindow>;
  /** How many events to ask for at most, in each span. */
  readonly limit: number;
}
