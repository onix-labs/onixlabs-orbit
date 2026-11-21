import type { NeoBookmark } from './neo-bookmark';
import type { NeoDockedApp } from './neo-docked-app';
import type { NeoVisit } from './neo-visit';

/**
 * What was read from Neo's data folder. Entries that did not check out are left out one by one, so
 * one damaged entry never loses the rest.
 */
export interface NeoData {
  /** Whether any of Neo's files was there to read. */
  readonly isFound: boolean;
  readonly bookmarks: ReadonlyArray<NeoBookmark>;
  readonly visits: ReadonlyArray<NeoVisit>;
  readonly dockedApps: ReadonlyArray<NeoDockedApp>;
}
